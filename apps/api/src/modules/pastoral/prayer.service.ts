import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
import { can } from '../../common/access/access';
import type { Env } from '../../config/env';
import { PrismaService } from '../../database/prisma.service';
import type { PrayerRequest, PrayerStatus, Prisma } from '../../generated/prisma/client';
import type { CurrentAuth } from '../auth/guards';
import { MailService } from '../mail/mail.service';
import type { PrayerDto } from './prayer.controller';
import { history, notice, usersWith } from './shared';

@Injectable()
export class PrayerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  private email(to: string, what: string, path = '/dashboard/prayer') {
    return notice(this.config.get('FRONTEND_URL', { infer: true }), to, what, path);
  }

  async create(churchId: string, submitterId: string | null, dto: PrayerDto) {
    const anonymous = Boolean(dto.anonymous);
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.prayerRequest.create({
        data: {
          churchId,
          submitterId,
          anonymous,
          // Contact details would undo anonymity; accounts already have them.
          contactName: anonymous || submitterId ? null : (dto.contactName ?? null),
          contactDetail: anonymous || submitterId ? null : (dto.contactDetail ?? null),
          title: dto.title,
          description: dto.description,
          category: dto.category,
          visibility: dto.shareWithTeam ? 'PRAYER_TEAM' : 'PRIVATE',
        },
      });
      await tx.auditLog.create({
        data: {
          churchId,
          actorId: anonymous ? null : submitterId,
          action: 'prayer.submitted',
          targetId: row.id,
        },
      });
      for (const user of await usersWith(tx, churchId, 'prayer_requests.assign')) {
        await this.mail.queue(tx, this.email(user.email, 'A new prayer request is waiting.'));
      }
    });
  }

  /** The only rows a team account may see. */
  private scope(auth: CurrentAuth): Prisma.PrayerRequestWhereInput {
    if (can(auth, 'prayer_requests.assign')) return { churchId: auth.churchId };
    if (can(auth, 'prayer_requests.read')) {
      return {
        churchId: auth.churchId,
        OR: [{ visibility: 'PRAYER_TEAM' }, { assignedToId: auth.id }],
      };
    }
    return { churchId: auth.churchId, id: { in: [] } };
  }

  private summaryRow(r: PrayerRequest) {
    const { id, title, category, status, visibility, anonymous, createdAt, assignedToId } = r;
    return { id, title, category, status, visibility, anonymous, createdAt, assignedToId };
  }

  async mine(auth: CurrentAuth) {
    const rows = await this.prisma.prayerRequest.findMany({
      where: { churchId: auth.churchId, submitterId: auth.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    // Who is assigned is not the submitter's concern.
    return rows.map((r) => ({ ...this.summaryRow(r), assignedToId: null }));
  }

  async list(auth: CurrentAuth, query: PaginationQueryDto & { status?: PrayerStatus }) {
    const where: Prisma.PrayerRequestWhereInput = {
      AND: [
        this.scope(auth),
        query.status ? { status: query.status } : {},
        query.search ? { title: { contains: query.search, mode: 'insensitive' } } : {},
      ],
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.prayerRequest.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.prayerRequest.count({ where }),
    ]);
    return { items: rows.map((r) => this.summaryRow(r)), total };
  }

  async summary(auth: CurrentAuth) {
    const rows = await this.prisma.prayerRequest.groupBy({
      by: ['status'],
      where: this.scope(auth),
      _count: true,
    });
    return Object.fromEntries(rows.map((r) => [r.status, r._count]));
  }

  private async find(auth: CurrentAuth, id: string) {
    const row = await this.prisma.prayerRequest.findFirst({
      where: {
        id,
        OR: [this.scope(auth), { churchId: auth.churchId, submitterId: auth.id }],
      },
    });
    // Not found, not forbidden: existence is confidential too.
    if (!row) throw new NotFoundException('That prayer request was not found.');
    return row;
  }

  async get(auth: CurrentAuth, id: string) {
    const row = await this.find(auth, id);
    const mine = row.submitterId === auth.id;
    const assigns = can(auth, 'prayer_requests.assign');
    const team = Boolean(
      await this.prisma.prayerRequest.count({ where: { AND: [{ id }, this.scope(auth)] } }),
    );
    let requester: { name: string; contact: string | null } | null = null;
    if (!row.anonymous) {
      if (row.submitterId) {
        const user = await this.prisma.user.findUnique({ where: { id: row.submitterId } });
        if (user) requester = { name: user.name, contact: user.email };
      } else if (row.contactName || row.contactDetail) {
        requester = { name: row.contactName ?? 'No name given', contact: row.contactDetail };
      }
    }
    if (!mine) {
      await this.prisma.auditLog.create({
        data: { churchId: auth.churchId, actorId: auth.id, action: 'prayer.viewed', targetId: id },
      });
    }
    return {
      ...this.summaryRow(row),
      assignedToId: team ? row.assignedToId : null,
      description: row.description,
      requester,
      mine,
      canUpdate: team,
      history: await history(this.prisma, id, assigns),
    };
  }

  team(churchId: string) {
    return usersWith(this.prisma, churchId, 'prayer_requests.read').then((users) =>
      users.map(({ id, name }) => ({ id, name })),
    );
  }

  async setStatus(auth: CurrentAuth, id: string, status: PrayerStatus) {
    await this.prisma.$transaction(async (tx) => {
      const changed = await tx.prayerRequest.updateMany({
        where: { AND: [{ id }, this.scope(auth)] },
        data: { status },
      });
      if (!changed.count) throw new NotFoundException('That prayer request was not found.');
      await tx.auditLog.create({
        data: {
          churchId: auth.churchId,
          actorId: auth.id,
          action: `prayer.${status.toLowerCase()}`,
          targetId: id,
        },
      });
      if (status !== 'ACKNOWLEDGED') return;
      const row = await tx.prayerRequest.findUniqueOrThrow({ where: { id } });
      if (!row.submitterId) return;
      const user = await tx.user.findUnique({ where: { id: row.submitterId } });
      if (user) {
        await this.mail.queue(tx, this.email(user.email, 'Your prayer request has been received.'));
      }
    });
  }

  async assign(auth: CurrentAuth, id: string, userId: string) {
    const row = await this.find(auth, id);
    const user = (await usersWith(this.prisma, auth.churchId, 'prayer_requests.read')).find(
      (u) => u.id === userId,
    );
    if (!user) throw new BadRequestException('Choose someone on the prayer team.');
    await this.prisma.$transaction(async (tx) => {
      await tx.prayerRequest.update({ where: { id: row.id }, data: { assignedToId: userId } });
      await tx.auditLog.create({
        data: {
          churchId: auth.churchId,
          actorId: auth.id,
          action: 'prayer.assigned',
          targetId: id,
        },
      });
      await this.mail.queue(
        tx,
        this.email(user.email, 'A prayer request was assigned to you.', `/dashboard/prayer/${id}`),
      );
    });
  }
}
