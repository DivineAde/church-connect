import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { can, ledDepartmentIds, memberFor, requireDepartment } from '../../common/access/access';
import { PrismaService } from '../../database/prisma.service';
import { Prisma } from '../../generated/prisma/client';
import { randomToken } from '../auth/crypto';
import type { CurrentAuth } from '../auth/guards';
import type { CheckInDto, SessionDto } from './attendance.controller';

const HOUR = 3_600_000;

@Injectable()
export class AttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  private churchWide(auth: CurrentAuth) {
    return can(auth, 'attendance.read') || can(auth, 'attendance.create');
  }

  private async scope(auth: CurrentAuth): Promise<Prisma.ServiceSessionWhereInput> {
    if (this.churchWide(auth)) return { churchId: auth.churchId };
    const led = await ledDepartmentIds(this.prisma, auth);
    if (!led.length) throw new ForbiddenException('You do not have permission to view attendance.');
    return { churchId: auth.churchId, departmentId: { in: led } };
  }

  /** May this account add or correct records in this session? */
  private async writable(auth: CurrentAuth, id: string) {
    const session = await this.prisma.serviceSession.findFirst({
      where: { id, churchId: auth.churchId },
    });
    if (!session) throw new NotFoundException('That session was not found.');
    if (can(auth, 'attendance.create')) return session;
    if (!session.departmentId)
      throw new ForbiddenException('You do not have permission to record attendance.');
    await requireDepartment(this.prisma, auth, session.departmentId);
    return session;
  }

  async mine(auth: CurrentAuth) {
    const member = await memberFor(this.prisma, auth);
    if (!member) return [];
    const rows = await this.prisma.attendanceRecord.findMany({
      where: { memberId: member.id },
      include: { session: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    return rows.map((r) => ({ id: r.id, title: r.session.title, startsAt: r.session.startsAt }));
  }

  async sessions(auth: CurrentAuth, page: number, limit: number) {
    const where = await this.scope(auth);
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.serviceSession.findMany({
        where,
        include: { _count: { select: { records: true } }, department: true },
        orderBy: [{ startsAt: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.serviceSession.count({ where }),
    ]);
    const items = rows.map((s) => ({
      id: s.id,
      title: s.title,
      kind: s.kind,
      startsAt: s.startsAt,
      department: s.department?.name ?? null,
      present: s._count.records,
    }));
    return { items, total };
  }

  async session(auth: CurrentAuth, id: string) {
    await this.writable(auth, id);
    const session = await this.prisma.serviceSession.findUniqueOrThrow({
      where: { id },
      include: {
        records: { include: { member: true, visitor: true }, orderBy: { createdAt: 'desc' } },
      },
    });
    return {
      id,
      title: session.title,
      startsAt: session.startsAt,
      checkInCode: session.checkInCode,
      records: session.records.map((r) => ({
        id: r.id,
        name: `${(r.member ?? r.visitor)!.firstName} ${(r.member ?? r.visitor)!.lastName}`,
        visitor: Boolean(r.visitorId),
        method: r.method,
      })),
    };
  }

  async create(auth: CurrentAuth, dto: SessionDto) {
    if (dto.departmentId) {
      const found = await this.prisma.department.count({
        where: { id: dto.departmentId, churchId: auth.churchId },
      });
      if (!found) throw new NotFoundException('That department was not found.');
    }
    if (!can(auth, 'attendance.create')) {
      if (!dto.departmentId) throw new ForbiddenException('Choose a department you lead.');
      await requireDepartment(this.prisma, auth, dto.departmentId);
    }
    if (dto.eventId) {
      const found = await this.prisma.event.count({
        where: { id: dto.eventId, churchId: auth.churchId },
      });
      if (!found) throw new NotFoundException('That event was not found.');
    }
    return this.prisma.serviceSession.create({
      data: {
        title: dto.title,
        kind: dto.kind,
        startsAt: new Date(dto.startsAt),
        departmentId: dto.departmentId || null,
        eventId: dto.eventId || null,
        churchId: auth.churchId,
        checkInCode: randomToken(),
      },
    });
  }

  private async record(data: Prisma.AttendanceRecordUncheckedCreateInput) {
    try {
      await this.prisma.attendanceRecord.create({ data });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Already checked in.');
      }
      throw error;
    }
  }

  async checkIn(auth: CurrentAuth, id: string, dto: CheckInDto) {
    const session = await this.writable(auth, id);
    if (Boolean(dto.memberId) === Boolean(dto.visitorId)) {
      throw new BadRequestException('Choose one member or one visitor.');
    }
    const where = { id: dto.memberId ?? dto.visitorId, churchId: auth.churchId };
    const found = dto.memberId
      ? await this.prisma.member.count({
          where: {
            ...where,
            // A leader records only their own department's people.
            ...(!can(auth, 'attendance.create') && {
              departments: { some: { departmentId: session.departmentId!, leftAt: null } },
            }),
          },
        })
      : can(auth, 'attendance.create') && (await this.prisma.visitor.count({ where }));
    if (!found) throw new NotFoundException('That person was not found for this session.');
    await this.record({
      sessionId: id,
      memberId: dto.memberId,
      visitorId: dto.visitorId,
      method: 'MANUAL',
      recordedById: auth.id,
    });
  }

  /** A signed-in member scans the code shown at the venue. */
  async selfCheckIn(auth: CurrentAuth, code: string) {
    const session = await this.prisma.serviceSession.findFirst({
      where: { checkInCode: code, churchId: auth.churchId },
    });
    if (!session) throw new NotFoundException('That check-in code is not valid.');
    const now = Date.now();
    if (now < session.startsAt.getTime() - HOUR || now > session.startsAt.getTime() + 4 * HOUR) {
      throw new BadRequestException(
        'Check-in is open from one hour before until four hours after the start.',
      );
    }
    const member = await memberFor(this.prisma, auth);
    if (!member) {
      throw new BadRequestException('Your account is not linked to a member record. Ask an usher.');
    }
    if (session.departmentId) {
      const belongs = await this.prisma.departmentMembership.count({
        where: { departmentId: session.departmentId, memberId: member.id, leftAt: null },
      });
      if (!belongs) throw new ForbiddenException('This session is for another department.');
    }
    await this.record({
      sessionId: session.id,
      memberId: member.id,
      method: 'QR',
      recordedById: auth.id,
    });
    return session.title;
  }

  async correct(auth: CurrentAuth, sessionId: string, recordId: string) {
    await this.writable(auth, sessionId);
    const result = await this.prisma.attendanceRecord.deleteMany({
      where: { id: recordId, sessionId },
    });
    if (!result.count) throw new NotFoundException('That record was not found.');
    await this.prisma.auditLog.create({
      data: {
        churchId: auth.churchId,
        actorId: auth.id,
        action: 'attendance.removed',
        targetId: recordId,
      },
    });
  }
}
