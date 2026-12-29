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
import { can } from '../../common/access/access';
import type { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
import type { Env } from '../../config/env';
import { PrismaService } from '../../database/prisma.service';
import type { Prisma, WelfareRequest, WelfareStatus } from '../../generated/prisma/client';
import type { CurrentAuth } from '../auth/guards';
import { StorageService } from '../files/storage';
import { MailService } from '../mail/mail.service';
import { history, notice, usersWith } from '../pastoral/shared';
import type { WelfareDto } from './welfare.controller';

/** Where each status may be reached from, and which of the two roles may do it. */
const MOVES: Partial<Record<WelfareStatus, { from: WelfareStatus[]; by: 'officer' | 'approver' }>> =
  {
    VERIFIED: { from: ['UNDER_REVIEW'], by: 'officer' },
    APPROVED: { from: ['VERIFIED'], by: 'approver' },
    REJECTED: { from: ['SUBMITTED', 'UNDER_REVIEW', 'VERIFIED'], by: 'approver' },
    IN_PROGRESS: { from: ['APPROVED'], by: 'officer' },
    FULFILLED: { from: ['IN_PROGRESS'], by: 'officer' },
    CLOSED: { from: ['FULFILLED', 'REJECTED'], by: 'officer' },
  };

@Injectable()
export class WelfareService implements OnModuleInit, OnModuleDestroy {
  private timer?: NodeJS.Timeout;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly config: ConfigService<Env, true>,
    private readonly storage: StorageService,
  ) {}

  onModuleInit() {
    if (this.config.get('NODE_ENV', { infer: true }) === 'test') return;
    this.timer = setInterval(() => void this.redactExpired().catch(() => undefined), 6 * 3_600_000);
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  /** Retention: the record and its outcome stay, the personal text goes. */
  async redactExpired(months = this.config.get('WELFARE_RETENTION_MONTHS', { infer: true })) {
    if (!months) return 0;
    const before = new Date();
    before.setMonth(before.getMonth() - months);
    const due = await this.prisma.welfareRequest.findMany({
      where: {
        status: { in: ['CLOSED', 'REJECTED'] },
        updatedAt: { lt: before },
        redactedAt: null,
      },
      select: { id: true },
      take: 200,
    });
    const ids = due.map((d) => d.id);
    // Supporting documents are personal too, so they go with the text.
    const documents = await this.prisma.fileAsset.findMany({
      where: { purpose: 'WELFARE_DOCUMENT', ownerId: { in: ids } },
    });
    for (const document of documents) await this.storage.remove(document.key);
    await this.prisma.fileAsset.deleteMany({ where: { id: { in: documents.map((d) => d.id) } } });
    await this.prisma.$transaction([
      this.prisma.welfareNote.deleteMany({ where: { requestId: { in: ids } } }),
      this.prisma.welfareRequest.updateMany({
        where: { id: { in: ids } },
        data: {
          details: 'Removed under the retention policy.',
          contactName: 'Removed',
          contactPhone: '',
          redactedAt: new Date(),
        },
      }),
    ]);
    return ids.length;
  }

  private async tell(tx: Prisma.TransactionClient, userId: string, what: string, id: string) {
    const user = await tx.user.findUnique({ where: { id: userId } });
    if (!user) return;
    const url = this.config.get('FRONTEND_URL', { infer: true });
    await this.mail.queue(
      tx,
      notice(url, user.email, what, `/dashboard/welfare/${id}`, 'welfare update'),
    );
  }

  private log(
    db: Prisma.TransactionClient,
    churchId: string,
    actorId: string | null,
    id: string,
    action: string,
  ) {
    return db.auditLog.create({
      data: { churchId, actorId, action: `welfare.${action}`, targetId: id },
    });
  }

  async create(churchId: string, requesterId: string | null, dto: WelfareDto) {
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.welfareRequest.create({
        data: {
          churchId,
          requesterId,
          contactName: dto.contactName,
          contactPhone: dto.contactPhone,
          type: dto.type,
          details: dto.details,
        },
      });
      await this.log(tx, churchId, requesterId, row.id, 'submitted');
      for (const user of await usersWith(tx, churchId, 'welfare.approve')) {
        await this.tell(tx, user.id, 'A new welfare request is waiting.', row.id);
      }
    });
  }

  private scope(auth: CurrentAuth): Prisma.WelfareRequestWhereInput {
    if (can(auth, 'welfare.approve')) return { churchId: auth.churchId };
    if (can(auth, 'welfare.manage')) return { churchId: auth.churchId, officerId: auth.id };
    return { churchId: auth.churchId, id: { in: [] } };
  }

  /** List rows carry no description. */
  private row(r: WelfareRequest) {
    const { id, type, status, contactName, officerId, createdAt } = r;
    return { id, type, status, contactName, officerId, createdAt };
  }

  async mine(auth: CurrentAuth) {
    const rows = await this.prisma.welfareRequest.findMany({
      where: { churchId: auth.churchId, requesterId: auth.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return rows.map((r) => ({ ...this.row(r), officerId: null }));
  }

  async list(auth: CurrentAuth, query: PaginationQueryDto & { status?: WelfareStatus }) {
    const where = { AND: [this.scope(auth), query.status ? { status: query.status } : {}] };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.welfareRequest.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.welfareRequest.count({ where }),
    ]);
    return { items: rows.map((r) => this.row(r)), total };
  }

  async summary(auth: CurrentAuth) {
    const where = this.scope(auth);
    const [status, type] = await Promise.all([
      this.prisma.welfareRequest.groupBy({ by: ['status'], where, _count: true }),
      this.prisma.welfareRequest.groupBy({ by: ['type'], where, _count: true }),
    ]);
    return {
      status: Object.fromEntries(status.map((r) => [r.status, r._count])),
      type: Object.fromEntries(type.map((r) => [r.type, r._count])),
    };
  }

  async officers(churchId: string) {
    const users = await usersWith(this.prisma, churchId, 'welfare.manage');
    return users.map(({ id, name }) => ({ id, name }));
  }

  private async find(auth: CurrentAuth, id: string) {
    const row = await this.prisma.welfareRequest.findFirst({
      where: { id, OR: [this.scope(auth), { churchId: auth.churchId, requesterId: auth.id }] },
    });
    if (!row) throw new NotFoundException('That request was not found.');
    return row;
  }

  /** Staff never act on their own request. */
  private roles(auth: CurrentAuth, row: WelfareRequest) {
    const mine = row.requesterId === auth.id;
    return {
      mine,
      officer: !mine && row.officerId === auth.id && can(auth, 'welfare.manage'),
      approver: !mine && can(auth, 'welfare.approve'),
    };
  }

  async get(auth: CurrentAuth, id: string) {
    const row = await this.find(auth, id);
    const roles = this.roles(auth, row);
    const staff = roles.officer || roles.approver;
    if (!roles.mine) await this.log(this.prisma, auth.churchId, auth.id, id, 'viewed');
    const notes = staff
      ? await this.prisma.welfareNote.findMany({
          where: { requestId: id },
          orderBy: { createdAt: 'desc' },
        })
      : [];
    const authors = await this.prisma.user.findMany({
      where: { id: { in: notes.map((n) => n.authorId) } },
      select: { id: true, name: true },
    });
    const next = (Object.keys(MOVES) as WelfareStatus[]).filter((status) => {
      const move = MOVES[status]!;
      return move.from.includes(row.status) && roles[move.by];
    });
    return {
      ...this.row(row),
      officerId: staff ? row.officerId : null,
      contactPhone: row.contactPhone,
      details: row.details,
      mine: roles.mine,
      canAssign: roles.approver,
      canNote: staff,
      canWithdraw: roles.mine && ['SUBMITTED', 'UNDER_REVIEW', 'VERIFIED'].includes(row.status),
      next,
      notes: notes.map((n) => ({
        id: n.id,
        body: n.body,
        at: n.createdAt,
        by: authors.find((a) => a.id === n.authorId)?.name ?? null,
      })),
      history: await history(this.prisma, id, roles.approver),
    };
  }

  async assign(auth: CurrentAuth, id: string, officerId: string) {
    const row = await this.find(auth, id);
    if (row.requesterId === auth.id || row.requesterId === officerId) {
      throw new BadRequestException('Nobody may handle their own request.');
    }
    if (!(await this.officers(auth.churchId)).some((u) => u.id === officerId)) {
      throw new BadRequestException('Choose a welfare officer.');
    }
    await this.prisma.$transaction(async (tx) => {
      const changed = await tx.welfareRequest.updateMany({
        where: { id, status: { notIn: ['CLOSED', 'REJECTED'] } },
        data: { officerId, ...(row.status === 'SUBMITTED' && { status: 'UNDER_REVIEW' }) },
      });
      if (!changed.count) throw new ConflictException('This request is finished.');
      await this.log(tx, auth.churchId, auth.id, id, 'assigned');
      await this.tell(tx, officerId, 'A welfare request was assigned to you.', id);
    });
  }

  async setStatus(auth: CurrentAuth, id: string, status: WelfareStatus) {
    const row = await this.find(auth, id);
    const move = MOVES[status];
    if (!move) throw new BadRequestException('That status cannot be set directly.');
    if (!this.roles(auth, row)[move.by]) {
      throw new ForbiddenException(
        move.by === 'officer'
          ? 'Only the assigned officer can do this.'
          : 'Only an approver can do this.',
      );
    }
    await this.prisma.$transaction(async (tx) => {
      const changed = await tx.welfareRequest.updateMany({
        where: { id, status: { in: move.from } },
        data: { status },
      });
      if (!changed.count) {
        throw new ConflictException('This request has changed. Refresh and try again.');
      }
      await this.log(tx, auth.churchId, auth.id, id, status.toLowerCase());
      if (status === 'VERIFIED') {
        for (const user of await usersWith(tx, auth.churchId, 'welfare.approve')) {
          await this.tell(tx, user.id, 'A welfare request is ready for a decision.', id);
        }
      } else if (row.requesterId) {
        await this.tell(tx, row.requesterId, 'There is an update to your request.', id);
      }
    });
  }

  async addNote(auth: CurrentAuth, id: string, body: string) {
    const row = await this.find(auth, id);
    const roles = this.roles(auth, row);
    if (!roles.officer && !roles.approver) {
      throw new ForbiddenException('You cannot add notes to this request.');
    }
    await this.prisma.welfareNote.create({ data: { requestId: id, authorId: auth.id, body } });
  }

  async withdraw(auth: CurrentAuth, id: string) {
    const row = await this.find(auth, id);
    if (row.requesterId !== auth.id) {
      throw new ForbiddenException('Only the person who asked can withdraw it.');
    }
    await this.prisma.$transaction(async (tx) => {
      const changed = await tx.welfareRequest.updateMany({
        where: { id, status: { in: ['SUBMITTED', 'UNDER_REVIEW', 'VERIFIED'] } },
        data: { status: 'CLOSED' },
      });
      if (!changed.count) throw new ConflictException('This request can no longer be withdrawn.');
      await this.log(tx, auth.churchId, auth.id, id, 'withdrawn');
    });
  }
}
