import { ROLE_PERMISSIONS, ROLES, type Permission } from '@churchconnect/shared';
import type { PrismaService } from '../../database/prisma.service';
import type { Prisma } from '../../generated/prisma/client';

/** Active accounts of one church that hold a permission. */
export function usersWith(
  db: PrismaService | Prisma.TransactionClient,
  churchId: string,
  permission: Permission,
) {
  const roles = ROLES.filter((r) => ROLE_PERMISSIONS[r].includes(permission));
  return db.user.findMany({
    where: { churchId, status: 'ACTIVE', roles: { some: { role: { in: roles } } } },
    select: { id: true, name: true, email: true },
    orderBy: { name: 'asc' },
  });
}

/**
 * Who did what to a confidential record. Names are included only for those who may assign
 * cases; everyone else sees actions and times.
 */
export async function history(prisma: PrismaService, targetId: string, withNames: boolean) {
  const rows = await prisma.auditLog.findMany({
    where: { targetId, ...(!withNames && { NOT: { action: { endsWith: '.viewed' } } }) },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  const ids = withNames ? rows.flatMap((r) => (r.actorId ? [r.actorId] : [])) : [];
  const users = await prisma.user.findMany({
    where: { id: { in: ids } },
    select: { id: true, name: true },
  });
  return rows.map((r) => ({
    id: r.id,
    action: r.action.slice(r.action.indexOf('.') + 1),
    at: r.createdAt,
    by: users.find((u) => u.id === r.actorId)?.name ?? null,
  }));
}

/** Emails about pastoral care say that something changed and nothing else. */
export const notice = (
  frontendUrl: string,
  to: string,
  what: string,
  path: string,
  subject: 'pastoral care update' | 'welfare update' | 'volunteer update' = 'pastoral care update',
) => ({
  notify: {
    category: (
      {
        'pastoral care update': 'PASTORAL',
        'welfare update': 'WELFARE',
        'volunteer update': 'VOLUNTEERING',
      } as const
    )[subject],
    title: what,
    path,
  },
  to,
  subject: `ChurchConnect: ${subject}`,
  body: `${what}\n\nSign in to see it: ${frontendUrl}${path}`,
});
