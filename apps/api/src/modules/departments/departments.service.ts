import { Injectable, NotFoundException } from '@nestjs/common';
import { can, ledDepartmentIds, memberFor, requireDepartment } from '../../common/access/access';
import { PrismaService } from '../../database/prisma.service';
import type { CurrentAuth } from '../auth/guards';
import type { DepartmentDto, MembershipDto } from './departments.controller';

@Injectable()
export class DepartmentsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Managers see every department, leaders theirs, everyone else those they belong to. */
  async list(auth: CurrentAuth) {
    const led = await ledDepartmentIds(this.prisma, auth);
    const member = await memberFor(this.prisma, auth);
    const rows = await this.prisma.department.findMany({
      where: {
        churchId: auth.churchId,
        ...(!can(auth, 'departments.manage') && {
          members: {
            some: { memberId: member?.id ?? '00000000-0000-0000-0000-000000000000', leftAt: null },
          },
        }),
      },
      include: { _count: { select: { members: { where: { leftAt: null } } } } },
      orderBy: { name: 'asc' },
    });
    return rows.map((d) => ({
      id: d.id,
      name: d.name,
      description: d.description,
      memberCount: d._count.members,
      canManage: can(auth, 'departments.manage') || led.includes(d.id),
    }));
  }

  private async find(auth: CurrentAuth, id: string) {
    const department = await this.prisma.department.findFirst({
      where: { id, churchId: auth.churchId },
    });
    if (!department) throw new NotFoundException('That department was not found.');
    return department;
  }

  async members(auth: CurrentAuth, id: string) {
    await this.find(auth, id);
    await requireDepartment(this.prisma, auth, id);
    const rows = await this.prisma.departmentMembership.findMany({
      where: { departmentId: id, leftAt: null },
      include: { member: { select: { firstName: true, lastName: true, phone: true } } },
      orderBy: [{ isLeader: 'desc' }, { joinedAt: 'asc' }],
    });
    return rows.map((r) => ({
      memberId: r.memberId,
      name: `${r.member.firstName} ${r.member.lastName}`,
      phone: r.member.phone,
      isLeader: r.isLeader,
    }));
  }

  create(auth: CurrentAuth, dto: DepartmentDto) {
    return this.prisma.department.create({ data: { ...dto, churchId: auth.churchId } });
  }

  async update(auth: CurrentAuth, id: string, dto: DepartmentDto) {
    await this.find(auth, id);
    return this.prisma.department.update({ where: { id }, data: dto });
  }

  async addMember(auth: CurrentAuth, id: string, dto: MembershipDto) {
    await this.find(auth, id);
    await requireDepartment(this.prisma, auth, id);
    const member = await this.prisma.member.findFirst({
      where: { id: dto.memberId, churchId: auth.churchId },
    });
    if (!member) throw new NotFoundException('That member was not found.');
    const key = { departmentId_memberId: { departmentId: id, memberId: member.id } };
    const existing = await this.prisma.departmentMembership.findUnique({ where: key });
    // Only a manager can appoint or remove leadership; a leader keeps what is there.
    const isLeader = can(auth, 'departments.manage')
      ? Boolean(dto.isLeader)
      : Boolean(existing && !existing.leftAt && existing.isLeader);
    await this.prisma.$transaction([
      this.prisma.departmentMembership.upsert({
        where: key,
        create: { departmentId: id, memberId: member.id, isLeader },
        update: { isLeader, leftAt: null, ...(existing?.leftAt && { joinedAt: new Date() }) },
      }),
      this.audit(auth, 'departments.member_added', `${id}:${member.id}`),
    ]);
  }

  async removeMember(auth: CurrentAuth, id: string, memberId: string) {
    await this.find(auth, id);
    await requireDepartment(this.prisma, auth, id);
    const result = await this.prisma.departmentMembership.updateMany({
      where: {
        departmentId: id,
        memberId,
        leftAt: null,
        ...(!can(auth, 'departments.manage') && { isLeader: false }),
      },
      data: { leftAt: new Date(), isLeader: false },
    });
    if (!result.count) throw new NotFoundException('That person cannot be removed by you.');
    await this.audit(auth, 'departments.member_removed', `${id}:${memberId}`);
  }

  private audit(auth: CurrentAuth, action: string, targetId: string) {
    return this.prisma.auditLog.create({
      data: { churchId: auth.churchId, actorId: auth.id, action, targetId },
    });
  }
}
