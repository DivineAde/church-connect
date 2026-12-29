import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { can, ledDepartmentIds, memberFor } from '../../common/access/access';
import { toDate } from '../../common/validation/fields';
import type { Env } from '../../config/env';
import { PrismaService } from '../../database/prisma.service';
import type { Prisma } from '../../generated/prisma/client';
import type { CurrentAuth } from '../auth/guards';
import { MailService } from '../mail/mail.service';
import type { AnnouncementDto } from './announcements.controller';

@Injectable()
export class AnnouncementsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AnnouncementsService.name);
  private timer?: NodeJS.Timeout;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  onModuleInit() {
    if (this.config.get('NODE_ENV', { infer: true }) === 'test') return;
    this.timer = setInterval(
      () => void this.emailDue().catch(() => this.logger.warn('Announcement notices failed')),
      60_000,
    );
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  /** Tells people once the publish time arrives: in the app, and by email if asked. */
  async emailDue() {
    const due = await this.prisma.announcement.findMany({
      where: {
        emailedAt: null,
        publishAt: { lte: new Date() },
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      take: 5,
    });
    for (const a of due) {
      const users = await this.prisma.user.findMany({
        where: {
          churchId: a.churchId,
          status: 'ACTIVE',
          emailVerifiedAt: { not: null },
          ...(a.departmentId && {
            member: { departments: { some: { departmentId: a.departmentId, leftAt: null } } },
          }),
        },
        select: { id: true, email: true },
      });
      await this.prisma.$transaction(async (tx) => {
        const claimed = await tx.announcement.updateMany({
          where: { id: a.id, emailedAt: null },
          data: { emailedAt: new Date() },
        });
        if (!claimed.count) return;
        for (const u of users) {
          const notify = {
            category: 'ANNOUNCEMENTS' as const,
            title: a.title,
            path: '/dashboard/announcements',
          };
          if (a.sendEmail) {
            await this.mail.queue(tx, { to: u.email, subject: a.title, body: a.body, notify });
          } else {
            await tx.notification.create({ data: { userId: u.id, ...notify } });
          }
        }
      });
    }
  }

  async list(auth: CurrentAuth) {
    const all = can(auth, 'announcements.manage');
    const led = await ledDepartmentIds(this.prisma, auth);
    const member = await memberFor(this.prisma, auth);
    const mine = member
      ? (
          await this.prisma.departmentMembership.findMany({
            where: { memberId: member.id, leftAt: null },
          })
        ).map((m) => m.departmentId)
      : [];
    const now = new Date();
    const visible: Prisma.AnnouncementWhereInput = {
      publishAt: { lte: now },
      AND: [
        { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
        { OR: [{ departmentId: null }, { departmentId: { in: mine } }] },
      ],
    };
    const rows = await this.prisma.announcement.findMany({
      where: {
        churchId: auth.churchId,
        ...(!all && { OR: [visible, { departmentId: { in: led } }] }),
      },
      include: { department: true, reads: { where: { userId: auth.id } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    const files = await this.prisma.fileAsset.findMany({
      where: { purpose: 'ANNOUNCEMENT_ATTACHMENT', ownerId: { in: rows.map((r) => r.id) } },
    });
    return rows.map((a) => ({
      id: a.id,
      title: a.title,
      body: a.body,
      departmentId: a.departmentId,
      department: a.department?.name ?? null,
      publishAt: a.publishAt,
      expiresAt: a.expiresAt,
      sendEmail: a.sendEmail,
      isPublic: a.isPublic,
      files: files.filter((f) => f.ownerId === a.id).map(({ id, name }) => ({ id, name })),
      read: a.reads.length > 0,
      canManage: all || Boolean(a.departmentId && led.includes(a.departmentId)),
    }));
  }

  /** Managers post anywhere in the church; leaders only to their departments. */
  private async requireScope(auth: CurrentAuth, departmentId: string | null | undefined) {
    if (departmentId) {
      const exists = await this.prisma.department.count({
        where: { id: departmentId, churchId: auth.churchId },
      });
      if (!exists) throw new NotFoundException('That department was not found.');
    }
    if (can(auth, 'announcements.manage')) return;
    if (!departmentId || !(await ledDepartmentIds(this.prisma, auth)).includes(departmentId)) {
      throw new ForbiddenException('You can only post to departments you lead.');
    }
  }

  private async find(auth: CurrentAuth, id: string) {
    const found = await this.prisma.announcement.findFirst({
      where: { id, churchId: auth.churchId },
    });
    if (!found) throw new NotFoundException('That announcement was not found.');
    return found;
  }

  private data(dto: AnnouncementDto) {
    const { publishNow, publishAt, expiresAt, departmentId, ...rest } = dto;
    return {
      ...rest,
      // A department notice is never a public one.
      isPublic: Boolean(dto.isPublic) && !departmentId,
      departmentId: departmentId || null,
      publishAt: publishNow ? new Date() : (toDate(publishAt) ?? null),
      expiresAt: toDate(expiresAt) ?? null,
    };
  }

  async create(auth: CurrentAuth, dto: AnnouncementDto) {
    await this.requireScope(auth, dto.departmentId);
    await this.prisma.announcement.create({
      data: { ...this.data(dto), churchId: auth.churchId, authorId: auth.id },
    });
  }

  async update(auth: CurrentAuth, id: string, dto: AnnouncementDto) {
    const current = await this.find(auth, id);
    await this.requireScope(auth, current.departmentId);
    await this.requireScope(auth, dto.departmentId);
    await this.prisma.announcement.update({ where: { id }, data: this.data(dto) });
  }

  async remove(auth: CurrentAuth, id: string) {
    const current = await this.find(auth, id);
    await this.requireScope(auth, current.departmentId);
    await this.prisma.announcement.delete({ where: { id } });
  }

  async markRead(auth: CurrentAuth, id: string) {
    if (!(await this.list(auth)).some((a) => a.id === id)) {
      throw new NotFoundException('That announcement was not found.');
    }
    await this.prisma.announcementRead.upsert({
      where: { announcementId_userId: { announcementId: id, userId: auth.id } },
      create: { announcementId: id, userId: auth.id },
      update: {},
    });
  }
}
