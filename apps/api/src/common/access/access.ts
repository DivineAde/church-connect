import { ForbiddenException } from '@nestjs/common';
import type { Permission } from '@churchconnect/shared';
import type { PrismaService } from '../../database/prisma.service';
import type { CurrentAuth } from '../../modules/auth/guards';

export const can = (auth: CurrentAuth, permission: Permission) =>
  auth.permissions.includes(permission);

export function requireAny(auth: CurrentAuth, ...permissions: Permission[]) {
  if (!permissions.some((p) => can(auth, p))) {
    throw new ForbiddenException('You do not have permission to perform this action.');
  }
}

/**
 * The member profile of an account. An unlinked profile with the same email is claimed, which is
 * safe because signing in requires that address to be verified.
 */
export async function memberFor(prisma: PrismaService, auth: CurrentAuth) {
  const linked = await prisma.member.findUnique({ where: { userId: auth.id } });
  if (linked) return linked.churchId === auth.churchId ? linked : null;
  const matches = await prisma.member.findMany({
    where: {
      churchId: auth.churchId,
      email: auth.email,
      userId: null,
      status: { not: 'ARCHIVED' },
    },
    take: 2,
  });
  // A shared family address is ambiguous: an administrator has to sort that out.
  if (matches.length !== 1) return null;
  return prisma.member.update({ where: { id: matches[0]!.id }, data: { userId: auth.id } });
}

/** Departments this account leads, through its member profile. */
export async function ledDepartmentIds(prisma: PrismaService, auth: CurrentAuth) {
  if (!can(auth, 'departments.lead')) return [];
  const member = await memberFor(prisma, auth);
  if (!member) return [];
  const rows = await prisma.departmentMembership.findMany({
    where: { memberId: member.id, isLeader: true, leftAt: null },
  });
  return rows.map((r) => r.departmentId);
}

export async function requireDepartment(prisma: PrismaService, auth: CurrentAuth, id: string) {
  if (can(auth, 'departments.manage')) return;
  if (!(await ledDepartmentIds(prisma, auth)).includes(id)) {
    throw new ForbiddenException('You can only manage departments you lead.');
  }
}
