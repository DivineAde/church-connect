import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { formatDateTime } from '@churchconnect/shared';
import { can, ledDepartmentIds } from '../../common/access/access';
import type { Env } from '../../config/env';
import { PrismaService } from '../../database/prisma.service';
import type { Opportunity, Prisma, VolunteerStatus } from '../../generated/prisma/client';
import type { CurrentAuth } from '../auth/guards';
import { MailService } from '../mail/mail.service';
import { notice } from '../pastoral/shared';
import type { OpportunityDto, ProfileDto } from './volunteers.controller';

@Injectable()
export class VolunteersService implements OnModuleInit, OnModuleDestroy {
  private timer?: NodeJS.Timeout;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  onModuleInit() {
    if (this.config.get('NODE_ENV', { infer: true }) === 'test') return;
    this.timer = setInterval(() => void this.remindDue().catch(() => undefined), 5 * 60_000);
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  private async tell(tx: Prisma.TransactionClient, userId: string, what: string) {
    const user = await tx.user.findUnique({ where: { id: userId } });
    if (!user) return;
    const url = this.config.get('FRONTEND_URL', { infer: true });
    await this.mail.queue(
      tx,
      notice(url, user.email, what, '/dashboard/volunteer', 'volunteer update'),
    );
  }

  async remindDue() {
    const due = await this.prisma.shift.findMany({
      where: {
        reminderSentAt: null,
        status: 'SIGNED_UP',
        opportunity: {
          cancelledAt: null,
          startsAt: { gt: new Date(), lte: new Date(Date.now() + 86_400_000) },
        },
      },
      include: { opportunity: true },
      take: 100,
    });
    for (const shift of due) {
      await this.prisma.$transaction(async (tx) => {
        const claimed = await tx.shift.updateMany({
          where: { id: shift.id, reminderSentAt: null },
          data: { reminderSentAt: new Date() },
        });
        if (!claimed.count) return;
        const { title, startsAt } = shift.opportunity;
        await this.tell(tx, shift.userId, `Reminder: ${title} starts ${formatDateTime(startsAt)}.`);
      });
    }
  }

  private async names(ids: string[]) {
    const users = await this.prisma.user.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true },
    });
    return new Map(users.map((u) => [u.id, u.name]));
  }

  async me(auth: CurrentAuth) {
    const [profile, shifts] = await Promise.all([
      this.prisma.volunteerProfile.findUnique({ where: { userId: auth.id } }),
      this.prisma.shift.findMany({
        where: { userId: auth.id },
        include: { opportunity: true },
        orderBy: { opportunity: { startsAt: 'desc' } },
        take: 100,
      }),
    ]);
    const total = await this.prisma.shift.aggregate({
      where: { userId: auth.id, status: 'ATTENDED' },
      _sum: { minutes: true },
    });
    return {
      profile,
      hours: (total._sum.minutes ?? 0) / 60,
      shifts: shifts.map((s) => ({
        id: s.id,
        status: s.status,
        hours: s.minutes / 60,
        title: s.opportunity.title,
        startsAt: s.opportunity.startsAt,
        cancelled: Boolean(s.opportunity.cancelledAt),
      })),
    };
  }

  /** Editing details keeps an approval; a declined or paused application is sent for review again. */
  async register(auth: CurrentAuth, dto: ProfileDto) {
    const data = {
      phone: dto.phone,
      skills: dto.skills,
      interests: dto.interests ?? null,
      availability: dto.availability,
    };
    const current = await this.prisma.volunteerProfile.findUnique({ where: { userId: auth.id } });
    await this.prisma.volunteerProfile.upsert({
      where: { userId: auth.id },
      create: { userId: auth.id, churchId: auth.churchId, ...data },
      update: { ...data, ...(current && current.status !== 'APPROVED' && { status: 'PENDING' }) },
    });
  }

  async profiles(churchId: string, status?: VolunteerStatus) {
    const rows = await this.prisma.volunteerProfile.findMany({
      where: { churchId, ...(status && { status }) },
      orderBy: { createdAt: 'desc' },
      take: 500,
    });
    const names = await this.names(rows.map((r) => r.userId));
    return rows.map((r) => ({
      userId: r.userId,
      name: names.get(r.userId) ?? 'Unknown',
      phone: r.phone,
      skills: r.skills,
      interests: r.interests,
      availability: r.availability,
      status: r.status,
    }));
  }

  async setStatus(auth: CurrentAuth, userId: string, status: VolunteerStatus) {
    await this.prisma.$transaction(async (tx) => {
      const changed = await tx.volunteerProfile.updateMany({
        where: { userId, churchId: auth.churchId },
        data: { status },
      });
      if (!changed.count) throw new NotFoundException('That volunteer was not found.');
      // Someone no longer approved is taken off future shifts.
      if (status !== 'APPROVED') {
        await tx.shift.deleteMany({
          where: { userId, status: 'SIGNED_UP', opportunity: { startsAt: { gt: new Date() } } },
        });
      }
      await tx.auditLog.create({
        data: {
          churchId: auth.churchId,
          actorId: auth.id,
          action: `volunteer.${status.toLowerCase()}`,
          targetId: userId,
        },
      });
      await this.tell(tx, userId, 'There is an update to your volunteer registration.');
    });
  }

  private async manager(auth: CurrentAuth) {
    const all = can(auth, 'volunteers.manage');
    const led = all ? [] : await ledDepartmentIds(this.prisma, auth);
    return (departmentId: string | null) =>
      all || (departmentId !== null && led.includes(departmentId));
  }

  async opportunities(auth: CurrentAuth, when: 'upcoming' | 'past') {
    const now = new Date();
    const manages = await this.manager(auth);
    const rows = await this.prisma.opportunity.findMany({
      where: {
        churchId: auth.churchId,
        endsAt: when === 'past' ? { lt: now } : { gte: now },
      },
      include: { shifts: { select: { userId: true } } },
      orderBy: { startsAt: when === 'past' ? 'desc' : 'asc' },
      take: 100,
    });
    return rows.map(({ shifts, churchId: _, ...o }) => ({
      ...o,
      filled: shifts.length,
      joined: shifts.some((s) => s.userId === auth.id),
      canManage: manages(o.departmentId),
    }));
  }

  private async opportunity(auth: CurrentAuth, id: string) {
    const row = await this.prisma.opportunity.findFirst({
      where: { id, churchId: auth.churchId },
    });
    if (!row) throw new NotFoundException('That opportunity was not found.');
    return row;
  }

  private async managed(auth: CurrentAuth, id: string) {
    const row = await this.opportunity(auth, id);
    if (!(await this.manager(auth))(row.departmentId)) {
      throw new ForbiddenException('You cannot manage this opportunity.');
    }
    return row;
  }

  private async data(auth: CurrentAuth, dto: OpportunityDto) {
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    if (endsAt <= startsAt) throw new BadRequestException('The end must be after the start.');
    const departmentId = dto.departmentId ?? null;
    if (!(await this.manager(auth))(departmentId)) {
      throw new ForbiddenException('Choose a department you lead.');
    }
    if (
      departmentId &&
      !(await this.prisma.department.count({
        where: { id: departmentId, churchId: auth.churchId },
      }))
    ) {
      throw new BadRequestException('That department was not found.');
    }
    return {
      title: dto.title,
      description: dto.description,
      location: dto.location,
      places: dto.places ?? null,
      departmentId,
      startsAt,
      endsAt,
    };
  }

  async create(auth: CurrentAuth, dto: OpportunityDto) {
    await this.prisma.opportunity.create({
      data: { churchId: auth.churchId, ...(await this.data(auth, dto)) },
    });
  }

  async update(auth: CurrentAuth, id: string, dto: OpportunityDto) {
    await this.managed(auth, id);
    await this.prisma.opportunity.update({ where: { id }, data: await this.data(auth, dto) });
  }

  async cancel(auth: CurrentAuth, id: string) {
    const row = await this.managed(auth, id);
    await this.prisma.$transaction(async (tx) => {
      const changed = await tx.opportunity.updateMany({
        where: { id, cancelledAt: null },
        data: { cancelledAt: new Date() },
      });
      if (!changed.count) throw new ConflictException('It is already cancelled.');
      for (const shift of await tx.shift.findMany({ where: { opportunityId: id } })) {
        await this.tell(tx, shift.userId, `${row.title} has been cancelled.`);
      }
    });
  }

  /** Places an approved volunteer, without overfilling or double-booking them. */
  private async place(row: Opportunity, userId: string, notify: boolean) {
    await this.prisma.$transaction(async (tx) => {
      // Locks in a fixed order: the volunteer, then the opportunity.
      await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${userId}::uuid FOR UPDATE`;
      await tx.$queryRaw`SELECT "id" FROM "volunteer_opportunities" WHERE "id" = ${row.id}::uuid FOR UPDATE`;
      const fresh = await tx.opportunity.findUniqueOrThrow({ where: { id: row.id } });
      if (fresh.cancelledAt || fresh.endsAt < new Date()) {
        throw new ConflictException('This opportunity is closed.');
      }
      const approved = await tx.volunteerProfile.count({
        where: { userId, churchId: row.churchId, status: 'APPROVED' },
      });
      if (!approved) throw new ForbiddenException('Only approved volunteers can be scheduled.');
      if (await tx.shift.count({ where: { opportunityId: row.id, userId } })) {
        throw new ConflictException('Already signed up.');
      }
      if (
        fresh.places &&
        (await tx.shift.count({ where: { opportunityId: row.id } })) >= fresh.places
      ) {
        throw new ConflictException('All places are filled.');
      }
      const clash = await tx.shift.count({
        where: {
          userId,
          opportunity: {
            cancelledAt: null,
            startsAt: { lt: fresh.endsAt },
            endsAt: { gt: fresh.startsAt },
          },
        },
      });
      if (clash) throw new ConflictException('That time overlaps another shift.');
      await tx.shift.create({ data: { opportunityId: row.id, userId } });
      if (notify) await this.tell(tx, userId, `You have been scheduled for ${row.title}.`);
    });
  }

  async signUp(auth: CurrentAuth, id: string) {
    await this.place(await this.opportunity(auth, id), auth.id, false);
  }

  async assign(auth: CurrentAuth, id: string, userId: string) {
    await this.place(await this.managed(auth, id), userId, true);
  }

  async leave(auth: CurrentAuth, id: string) {
    await this.opportunity(auth, id);
    const removed = await this.prisma.shift.deleteMany({
      where: {
        opportunityId: id,
        userId: auth.id,
        status: 'SIGNED_UP',
        opportunity: { startsAt: { gt: new Date() } },
      },
    });
    if (!removed.count) throw new ConflictException('You can no longer leave this shift.');
  }

  async roster(auth: CurrentAuth, id: string) {
    const row = await this.managed(auth, id);
    const [shifts, approved] = await Promise.all([
      this.prisma.shift.findMany({ where: { opportunityId: id }, orderBy: { createdAt: 'asc' } }),
      this.profiles(auth.churchId, 'APPROVED'),
    ]);
    const names = await this.names(shifts.map((s) => s.userId));
    return {
      title: row.title,
      startsAt: row.startsAt,
      endsAt: row.endsAt,
      cancelled: Boolean(row.cancelledAt),
      shifts: shifts.map((s) => ({
        id: s.id,
        name: names.get(s.userId) ?? 'Unknown',
        phone: approved.find((a) => a.userId === s.userId)?.phone ?? null,
        status: s.status,
        hours: s.minutes / 60,
      })),
      available: approved
        .filter((a) => !shifts.some((s) => s.userId === a.userId))
        .map((a) => ({ userId: a.userId, name: a.name })),
    };
  }

  async attendance(auth: CurrentAuth, shiftId: string, attended: boolean, hours?: number | null) {
    const shift = await this.prisma.shift.findUnique({ where: { id: shiftId } });
    if (!shift) throw new NotFoundException('That shift was not found.');
    const row = await this.managed(auth, shift.opportunityId);
    if (row.cancelledAt || row.startsAt > new Date()) {
      throw new ConflictException('Attendance opens when the shift starts.');
    }
    // Nobody signs off their own service hours.
    if (shift.userId === auth.id && !can(auth, 'volunteers.manage')) {
      throw new ForbiddenException('Ask another leader to record your hours.');
    }
    const scheduled = (row.endsAt.getTime() - row.startsAt.getTime()) / 60_000;
    await this.prisma.shift.update({
      where: { id: shiftId },
      data: {
        status: attended ? 'ATTENDED' : 'ABSENT',
        minutes: attended ? Math.round(hours ? hours * 60 : scheduled) : 0,
      },
    });
  }

  async report(churchId: string) {
    const rows = await this.prisma.shift.groupBy({
      by: ['userId'],
      where: { status: 'ATTENDED', opportunity: { churchId } },
      _sum: { minutes: true },
      _count: true,
    });
    const names = await this.names(rows.map((r) => r.userId));
    return rows
      .map((r) => ({
        userId: r.userId,
        name: names.get(r.userId) ?? 'Unknown',
        shifts: r._count,
        hours: (r._sum.minutes ?? 0) / 60,
      }))
      .sort((a, b) => b.hours - a.hours);
  }
}
