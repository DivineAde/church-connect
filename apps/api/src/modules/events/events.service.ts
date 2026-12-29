import {
  ConflictException,
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { formatDateTime } from '@churchconnect/shared';
import { can } from '../../common/access/access';
import type { Env } from '../../config/env';
import { PrismaService } from '../../database/prisma.service';
import type { CurrentAuth } from '../auth/guards';
import { MailService } from '../mail/mail.service';
import type { EventDto } from './events.controller';

@Injectable()
export class EventsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EventsService.name);
  private timer?: NodeJS.Timeout;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  onModuleInit() {
    if (this.config.get('NODE_ENV', { infer: true }) === 'test') return;
    this.timer = setInterval(
      () => void this.sendReminders().catch(() => this.logger.warn('Reminders failed')),
      5 * 60_000,
    );
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  /** One reminder, within a day of the start. */
  async sendReminders() {
    const due = await this.prisma.eventRegistration.findMany({
      where: {
        remindedAt: null,
        event: {
          status: 'PUBLISHED',
          startsAt: { gt: new Date(), lte: new Date(Date.now() + 86_400_000) },
        },
      },
      include: { event: true },
      take: 100,
    });
    for (const r of due) {
      const user = await this.prisma.user.findUnique({ where: { id: r.userId } });
      if (!user) continue;
      await this.prisma.$transaction(async (tx) => {
        const claimed = await tx.eventRegistration.updateMany({
          where: { eventId: r.eventId, userId: r.userId, remindedAt: null },
          data: { remindedAt: new Date() },
        });
        if (!claimed.count) return;
        await this.mail.queue(tx, {
          to: user.email,
          notify: {
            category: 'EVENTS',
            title: `Reminder: ${r.event.title}`,
            path: '/dashboard/events',
          },
          subject: `Reminder: ${r.event.title}`,
          body: `${r.event.title} starts ${formatDateTime(r.event.startsAt)} at ${r.event.location}.`,
        });
      });
    }
  }

  async list(auth: CurrentAuth, past: boolean) {
    const manage = can(auth, 'events.manage');
    const rows = await this.prisma.event.findMany({
      where: {
        churchId: auth.churchId,
        endsAt: past ? { lt: new Date() } : { gte: new Date() },
        ...(!manage && { status: { not: 'DRAFT' } }),
      },
      include: {
        _count: { select: { registrations: true } },
        registrations: { where: { userId: auth.id } },
      },
      orderBy: { startsAt: past ? 'desc' : 'asc' },
      take: 100,
    });
    const images = await this.prisma.fileAsset.findMany({
      where: { purpose: 'EVENT_IMAGE', ownerId: { in: rows.map((r) => r.id) } },
    });
    return rows.map(({ _count, registrations, churchId: _church, ...e }) => ({
      ...e,
      imageId: images.find((i) => i.ownerId === e.id)?.id ?? null,
      registeredCount: _count.registrations,
      registered: registrations.length > 0,
    }));
  }

  private async find(auth: CurrentAuth, id: string) {
    const event = await this.prisma.event.findFirst({ where: { id, churchId: auth.churchId } });
    if (!event) throw new NotFoundException('That event was not found.');
    return event;
  }

  private data(dto: EventDto) {
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    if (endsAt <= startsAt) throw new BadRequestException('The event must end after it starts.');
    return { ...dto, startsAt, endsAt, capacity: dto.capacity ?? null };
  }

  create(auth: CurrentAuth, dto: EventDto) {
    return this.prisma.event.create({ data: { ...this.data(dto), churchId: auth.churchId } });
  }

  async update(auth: CurrentAuth, id: string, dto: EventDto) {
    const event = await this.find(auth, id);
    if (event.status === 'CANCELLED')
      throw new ConflictException('A cancelled event cannot be edited.');
    await this.prisma.event.update({ where: { id }, data: this.data(dto) });
  }

  async setPublished(auth: CurrentAuth, id: string, published: boolean) {
    await this.find(auth, id);
    const changed = await this.prisma.event.updateMany({
      where: { id, status: published ? 'DRAFT' : 'PUBLISHED' },
      data: { status: published ? 'PUBLISHED' : 'DRAFT' },
    });
    if (!changed.count)
      throw new ConflictException('The event has already changed. Refresh the page.');
  }

  async cancel(auth: CurrentAuth, id: string) {
    const event = await this.find(auth, id);
    await this.prisma.$transaction(async (tx) => {
      const changed = await tx.event.updateMany({
        where: { id, status: { not: 'CANCELLED' } },
        data: { status: 'CANCELLED' },
      });
      if (!changed.count) return;
      for (const user of await this.registrants(id, tx)) {
        await this.mail.queue(tx, {
          to: user.email,
          notify: {
            category: 'EVENTS',
            title: `Cancelled: ${event.title}`,
            path: '/dashboard/events',
          },
          subject: `Cancelled: ${event.title}`,
          body: `${event.title}, planned for ${formatDateTime(event.startsAt)}, has been cancelled.`,
        });
      }
    });
  }

  private async registrants(
    eventId: string,
    db: Pick<PrismaService, 'eventRegistration' | 'user'>,
  ) {
    const rows = await db.eventRegistration.findMany({ where: { eventId } });
    return db.user.findMany({
      where: { id: { in: rows.map((r) => r.userId) } },
      select: { id: true, name: true, email: true },
      orderBy: { name: 'asc' },
    });
  }

  async registrations(auth: CurrentAuth, id: string) {
    await this.find(auth, id);
    return this.registrants(id, this.prisma);
  }

  async register(auth: CurrentAuth, id: string) {
    const event = await this.find(auth, id);
    await this.prisma.$transaction(async (tx) => {
      // Lock the event so two people cannot take the last place.
      await tx.$queryRaw`SELECT "id" FROM "events" WHERE "id" = ${id}::uuid FOR UPDATE`;
      const current = await tx.event.findUniqueOrThrow({ where: { id } });
      if (current.status !== 'PUBLISHED' || current.endsAt < new Date()) {
        throw new ConflictException('Registration is closed.');
      }
      const key = { eventId_userId: { eventId: id, userId: auth.id } };
      if (await tx.eventRegistration.findUnique({ where: key })) return;
      if (
        current.capacity &&
        (await tx.eventRegistration.count({ where: { eventId: id } })) >= current.capacity
      ) {
        throw new ConflictException('This event is full.');
      }
      await tx.eventRegistration.create({ data: { eventId: id, userId: auth.id } });
      await this.mail.queue(tx, {
        to: auth.email,
        notify: {
          category: 'EVENTS',
          title: `You are registered: ${event.title}`,
          path: '/dashboard/events',
        },
        subject: `You are registered: ${event.title}`,
        body: `${event.title} starts ${formatDateTime(event.startsAt)} at ${event.location}.`,
      });
    });
  }

  async unregister(auth: CurrentAuth, id: string) {
    await this.find(auth, id);
    await this.prisma.eventRegistration.deleteMany({ where: { eventId: id, userId: auth.id } });
  }
}
