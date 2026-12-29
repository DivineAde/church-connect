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
import { can } from '../../common/access/access';
import type { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
import type { Env } from '../../config/env';
import { PrismaService } from '../../database/prisma.service';
import type { CounsellingRequest, CounsellingStatus, Prisma } from '../../generated/prisma/client';
import type { CurrentAuth } from '../auth/guards';
import { MailService } from '../mail/mail.service';
import type { CounsellingDto, PreferredDto, ScheduleDto } from './counselling.controller';
import { history, notice, usersWith } from './shared';

const OPEN: CounsellingStatus[] = ['PENDING', 'APPROVED', 'SCHEDULED'];
/** Appointments are assumed to last an hour when checking for clashes. */
const SLOT_MS = 3_600_000;

function future(value: string) {
  const date = new Date(value);
  if (date.getTime() <= Date.now()) throw new BadRequestException('Choose a time in the future.');
  return date;
}

@Injectable()
export class CounsellingService implements OnModuleInit, OnModuleDestroy {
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

  private async tell(tx: Prisma.TransactionClient, userId: string, what: string, id: string) {
    const user = await tx.user.findUnique({ where: { id: userId } });
    if (!user) return;
    const url = this.config.get('FRONTEND_URL', { infer: true });
    await this.mail.queue(tx, notice(url, user.email, what, `/dashboard/counselling/${id}`));
  }

  private log(tx: Prisma.TransactionClient, auth: CurrentAuth, id: string, action: string) {
    return tx.auditLog.create({
      data: {
        churchId: auth.churchId,
        actorId: auth.id,
        action: `counselling.${action}`,
        targetId: id,
      },
    });
  }

  /** One reminder to both people, within a day of the appointment. */
  async remindDue() {
    const due = await this.prisma.counsellingRequest.findMany({
      where: {
        status: 'SCHEDULED',
        reminderSentAt: null,
        scheduledAt: { gt: new Date(), lte: new Date(Date.now() + 24 * SLOT_MS) },
      },
      take: 50,
    });
    for (const row of due) {
      await this.prisma.$transaction(async (tx) => {
        const claimed = await tx.counsellingRequest.updateMany({
          where: { id: row.id, reminderSentAt: null, status: 'SCHEDULED' },
          data: { reminderSentAt: new Date() },
        });
        if (!claimed.count) return;
        for (const userId of [row.requesterId, row.counsellorId!]) {
          await this.tell(
            tx,
            userId,
            `Reminder: you have an appointment on ${formatDateTime(row.scheduledAt!)}.`,
            row.id,
          );
        }
      });
    }
  }

  async create(auth: CurrentAuth, dto: CounsellingDto) {
    const preferredAt = future(dto.preferredAt);
    const alternativeAt = dto.alternativeAt ? future(dto.alternativeAt) : null;
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.counsellingRequest.create({
        data: {
          churchId: auth.churchId,
          requesterId: auth.id,
          category: dto.category,
          reason: dto.reason,
          mode: dto.mode,
          preferredAt,
          alternativeAt,
        },
      });
      await this.log(tx, auth, row.id, 'submitted');
      for (const user of await usersWith(tx, auth.churchId, 'counselling.assign')) {
        await this.tell(tx, user.id, 'A new counselling request is waiting.', row.id);
      }
    });
  }

  private scope(auth: CurrentAuth): Prisma.CounsellingRequestWhereInput {
    if (can(auth, 'counselling.assign')) return { churchId: auth.churchId };
    if (can(auth, 'counselling.manage')) {
      return { churchId: auth.churchId, counsellorId: auth.id };
    }
    return { churchId: auth.churchId, id: { in: [] } };
  }

  /** List rows: no reason text. Names are looked up in one query. */
  private async rows(list: CounsellingRequest[]) {
    const ids = list.flatMap((r) => [r.requesterId, ...(r.counsellorId ? [r.counsellorId] : [])]);
    const users = await this.prisma.user.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true },
    });
    const name = (id: string | null) => users.find((u) => u.id === id)?.name ?? null;
    return list.map((r) => ({
      id: r.id,
      category: r.category,
      mode: r.mode,
      status: r.status,
      preferredAt: r.preferredAt,
      alternativeAt: r.alternativeAt,
      scheduledAt: r.scheduledAt,
      venue: r.venue,
      requester: name(r.requesterId),
      counsellor: name(r.counsellorId),
      counsellorId: r.counsellorId,
      createdAt: r.createdAt,
    }));
  }

  async mine(auth: CurrentAuth) {
    return this.rows(
      await this.prisma.counsellingRequest.findMany({
        where: { churchId: auth.churchId, requesterId: auth.id },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    );
  }

  async list(auth: CurrentAuth, query: PaginationQueryDto & { status?: CounsellingStatus }) {
    const where = { AND: [this.scope(auth), query.status ? { status: query.status } : {}] };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.counsellingRequest.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.counsellingRequest.count({ where }),
    ]);
    return { items: await this.rows(rows), total };
  }

  async summary(auth: CurrentAuth) {
    const [counts, upcoming] = await Promise.all([
      this.prisma.counsellingRequest.groupBy({
        by: ['status'],
        where: this.scope(auth),
        _count: true,
      }),
      this.prisma.counsellingRequest.findMany({
        where: {
          AND: [this.scope(auth), { status: 'SCHEDULED', scheduledAt: { gte: new Date() } }],
        },
        orderBy: { scheduledAt: 'asc' },
        take: 20,
      }),
    ]);
    return {
      counts: Object.fromEntries(counts.map((r) => [r.status, r._count])),
      upcoming: await this.rows(upcoming),
    };
  }

  private async find(auth: CurrentAuth, id: string) {
    const row = await this.prisma.counsellingRequest.findFirst({
      where: {
        id,
        OR: [this.scope(auth), { churchId: auth.churchId, requesterId: auth.id }],
      },
    });
    if (!row) throw new NotFoundException('That request was not found.');
    return row;
  }

  async get(auth: CurrentAuth, id: string) {
    const row = await this.find(auth, id);
    const mine = row.requesterId === auth.id;
    const assigns = can(auth, 'counselling.assign') && !mine;
    if (!mine) await this.log(this.prisma, auth, id, 'viewed');
    return {
      ...(await this.rows([row]))[0]!,
      reason: row.reason,
      mine,
      isCounsellor: row.counsellorId === auth.id,
      canAssign: assigns,
      history: await history(this.prisma, id, assigns),
    };
  }

  async counsellors(churchId: string) {
    const users = await usersWith(this.prisma, churchId, 'counselling.manage');
    return users.map(({ id, name }) => ({ id, name }));
  }

  /** A state change that only succeeds from the states it is allowed from. */
  private async move(
    auth: CurrentAuth,
    id: string,
    from: CounsellingStatus[],
    data: Prisma.CounsellingRequestUncheckedUpdateManyInput,
    action: string,
    after: (tx: Prisma.TransactionClient) => Promise<unknown>,
  ) {
    await this.prisma.$transaction(async (tx) => {
      const changed = await tx.counsellingRequest.updateMany({
        where: { id, status: { in: from } },
        data,
      });
      if (!changed.count) {
        throw new ConflictException('This request has changed. Refresh and try again.');
      }
      await this.log(tx, auth, id, action);
      await after(tx);
    });
  }

  async assign(auth: CurrentAuth, id: string, userId: string) {
    const row = await this.find(auth, id);
    if (row.requesterId === userId) {
      throw new BadRequestException('A person cannot counsel their own request.');
    }
    if (!(await this.counsellors(auth.churchId)).some((u) => u.id === userId)) {
      throw new BadRequestException('Choose a counsellor.');
    }
    await this.move(
      auth,
      id,
      OPEN,
      {
        counsellorId: userId,
        status: 'PENDING',
        scheduledAt: null,
        venue: null,
        reminderSentAt: null,
      },
      'assigned',
      (tx) => this.tell(tx, userId, 'A counselling request was assigned to you.', id),
    );
  }

  private async asCounsellor(auth: CurrentAuth, id: string) {
    const row = await this.find(auth, id);
    if (row.counsellorId !== auth.id) {
      throw new ForbiddenException('Only the assigned counsellor can do this.');
    }
    return row;
  }

  private async asRequester(auth: CurrentAuth, id: string) {
    const row = await this.find(auth, id);
    if (row.requesterId !== auth.id) {
      throw new ForbiddenException('Only the person who asked can do this.');
    }
    return row;
  }

  private async assertFree(
    tx: Prisma.TransactionClient,
    counsellorId: string,
    at: Date,
    id: string,
  ) {
    // Serialises bookings for one counsellor, so two requests cannot take the same hour.
    await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${counsellorId}::uuid FOR UPDATE`;
    const clash = await tx.counsellingRequest.count({
      where: {
        id: { not: id },
        counsellorId,
        status: { in: ['APPROVED', 'SCHEDULED'] },
        scheduledAt: {
          gt: new Date(at.getTime() - SLOT_MS),
          lt: new Date(at.getTime() + SLOT_MS),
        },
      },
    });
    if (clash) throw new ConflictException('You already have an appointment at that time.');
  }

  /** A time the person asked for is booked at once; any other time needs their agreement. */
  async schedule(auth: CurrentAuth, id: string, dto: ScheduleDto) {
    const row = await this.asCounsellor(auth, id);
    const at = future(dto.startsAt);
    const asked = [row.preferredAt, row.alternativeAt].some((d) => d?.getTime() === at.getTime());
    const status = asked ? 'SCHEDULED' : 'APPROVED';
    await this.move(
      auth,
      id,
      OPEN,
      { status, scheduledAt: at, venue: dto.venue ?? null, reminderSentAt: null },
      asked ? 'scheduled' : 'proposed',
      async (tx) => {
        await this.assertFree(tx, auth.id, at, id);
        await this.tell(
          tx,
          row.requesterId,
          asked ? 'Your appointment is confirmed.' : 'A new appointment time was suggested.',
          id,
        );
      },
    );
  }

  async accept(auth: CurrentAuth, id: string) {
    const row = await this.asRequester(auth, id);
    if (row.scheduledAt && row.scheduledAt.getTime() <= Date.now()) {
      throw new ConflictException('That time has passed. Ask for another time.');
    }
    await this.move(auth, id, ['APPROVED'], { status: 'SCHEDULED' }, 'scheduled', (tx) =>
      this.tell(tx, row.counsellorId!, 'A suggested appointment time was accepted.', id),
    );
  }

  async reschedule(auth: CurrentAuth, id: string, dto: PreferredDto) {
    const row = await this.asRequester(auth, id);
    await this.move(
      auth,
      id,
      OPEN,
      {
        status: 'PENDING',
        preferredAt: future(dto.preferredAt),
        alternativeAt: dto.alternativeAt ? future(dto.alternativeAt) : null,
        scheduledAt: null,
        venue: null,
        reminderSentAt: null,
      },
      'new_time_requested',
      async (tx) => {
        if (row.counsellorId) {
          await this.tell(tx, row.counsellorId, 'A different appointment time was requested.', id);
        }
      },
    );
  }

  async decline(auth: CurrentAuth, id: string) {
    const row = await this.find(auth, id);
    const allowed =
      row.counsellorId === auth.id ||
      (can(auth, 'counselling.assign') && row.requesterId !== auth.id);
    if (!allowed) throw new ForbiddenException('You cannot decline this request.');
    await this.move(
      auth,
      id,
      ['PENDING', 'APPROVED'],
      { status: 'DECLINED', scheduledAt: null },
      'declined',
      (tx) => this.tell(tx, row.requesterId, 'There is an update to your request.', id),
    );
  }

  async cancel(auth: CurrentAuth, id: string) {
    const row = await this.find(auth, id);
    const mine = row.requesterId === auth.id;
    if (!mine && row.counsellorId !== auth.id) {
      throw new ForbiddenException('You cannot cancel this appointment.');
    }
    const other = mine ? row.counsellorId : row.requesterId;
    await this.move(auth, id, OPEN, { status: 'CANCELLED' }, 'cancelled', async (tx) => {
      if (other) await this.tell(tx, other, 'An appointment was cancelled.', id);
    });
  }

  async complete(auth: CurrentAuth, id: string) {
    const row = await this.asCounsellor(auth, id);
    if (row.scheduledAt && row.scheduledAt.getTime() > Date.now()) {
      throw new ConflictException('The appointment has not happened yet.');
    }
    await this.move(auth, id, ['SCHEDULED'], { status: 'COMPLETED' }, 'completed', async () => {});
  }
}
