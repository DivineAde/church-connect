import { BadRequestException, Injectable } from '@nestjs/common';
import { can } from '../../common/access/access';
import { PrismaService } from '../../database/prisma.service';
import type { CurrentAuth } from '../auth/guards';
import type { ReportQueryDto } from './reports.controller';

const DAY = 86_400_000;
const counts = <K extends string>(rows: { _count: number }[], key: K) =>
  (rows as ({ _count: number } & Record<K, string>)[]).map((r) => ({
    label: r[key],
    value: r._count,
  }));

/** Aggregates only. No names, and nothing written by the people behind the numbers. */
@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async overview(auth: CurrentAuth, query: ReportQueryDto) {
    const { churchId } = auth;
    const to = query.to ? new Date(new Date(query.to).getTime() + DAY) : new Date();
    const from = query.from ? new Date(query.from) : new Date(to.getTime() - 90 * DAY);
    if (from >= to) throw new BadRequestException('The start date must be before the end date.');
    // The period immediately before, of the same length.
    const before = new Date(from.getTime() - (to.getTime() - from.getTime()));
    const { departmentId, eventId } = query;
    const current = { gte: from, lt: to };
    const previous = { gte: before, lt: from };
    const sessionWhere = (startsAt: typeof current) => ({
      churchId,
      startsAt,
      ...(departmentId && { departmentId }),
      ...(eventId && { eventId }),
    });
    const db = this.prisma;
    const inDepartment = departmentId
      ? { departments: { some: { departmentId, leftAt: null } } }
      : {};
    const members = { churchId, status: { not: 'ARCHIVED' as const }, ...inDepartment };
    const compare = async (count: (range: typeof current) => Promise<number>) => ({
      value: await count(current),
      previous: await count(previous),
    });

    const [total, active, newMembers, visitors, attendance] = await Promise.all([
      db.member.count({ where: members }),
      db.member.count({ where: { ...members, status: 'ACTIVE' } }),
      compare((createdAt) => db.member.count({ where: { ...members, createdAt } })),
      compare((firstVisit) => db.visitor.count({ where: { churchId, firstVisit } })),
      compare((startsAt) =>
        db.attendanceRecord.count({ where: { session: sessionWhere(startsAt) } }),
      ),
    ]);
    const [sessions, departments, joined, statuses, events, followUp, upcoming, volunteers] =
      await Promise.all([
        db.serviceSession.findMany({
          where: sessionWhere(current),
          include: { _count: { select: { records: true } } },
          orderBy: { startsAt: 'asc' },
          take: 200,
        }),
        db.department.findMany({
          where: { churchId, ...(departmentId && { id: departmentId }) },
          include: { _count: { select: { members: { where: { leftAt: null } } } } },
          orderBy: { name: 'asc' },
        }),
        db.member.findMany({ where: members, select: { createdAt: true } }),
        db.member.groupBy({ by: ['status'], where: { churchId, ...inDepartment }, _count: true }),
        db.event.findMany({
          where: { churchId, startsAt: current, ...(eventId && { id: eventId }) },
          include: { _count: { select: { registrations: true } } },
          orderBy: { startsAt: 'desc' },
          take: 10,
        }),
        db.visitor.groupBy({
          by: ['status'],
          where: { churchId, firstVisit: current },
          _count: true,
        }),
        db.event.count({
          where: { churchId, status: 'PUBLISHED', startsAt: { gte: new Date() } },
        }),
        db.shift.aggregate({
          where: { status: 'ATTENDED', opportunity: { churchId, startsAt: current } },
          _sum: { minutes: true },
          _count: true,
        }),
      ]);

    // Cumulative members at the end of each of the last twelve months.
    const growth = Array.from({ length: 12 }, (_, i) => {
      const end = new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth() - 10 + i, 1));
      const month = new Date(end.getTime() - DAY);
      return {
        label: month.toLocaleDateString('en-GB', {
          month: 'short',
          year: '2-digit',
          timeZone: 'UTC',
        }),
        value: joined.filter((m) => m.createdAt < end).length,
      };
    });

    const range = { churchId, createdAt: current };
    const by = ['status' as const];
    const prayer = can(auth, 'prayer_requests.assign')
      ? await db.prayerRequest.groupBy({ by, where: range, _count: true })
      : null;
    const counselling = can(auth, 'counselling.assign')
      ? await db.counsellingRequest.groupBy({ by, where: range, _count: true })
      : null;
    const welfare = can(auth, 'welfare.approve')
      ? await db.welfareRequest.groupBy({ by, where: range, _count: true })
      : null;

    return {
      from,
      to,
      totals: { members: total, activeMembers: active, upcomingEvents: upcoming },
      newMembers,
      visitors,
      attendance,
      trend: sessions.map((s) => ({ label: s.startsAt, name: s.title, value: s._count.records })),
      growth,
      departments: departments.map((d) => ({ label: d.name, value: d._count.members })),
      memberStatus: counts(statuses, 'status'),
      events: events.map((e) => ({ label: e.title, value: e._count.registrations })),
      followUp: counts(followUp, 'status'),
      volunteers: { shifts: volunteers._count, hours: (volunteers._sum.minutes ?? 0) / 60 },
      // Sensitive modules: counts, and only for those who already see every record.
      prayer: prayer && counts(prayer, 'status'),
      counselling: counselling && counts(counselling, 'status'),
      welfare: welfare && counts(welfare, 'status'),
    };
  }
}
