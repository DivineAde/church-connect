import type { Prisma } from '../../generated/prisma/client';

export async function nextMemberNumber(tx: Prisma.TransactionClient, churchId: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${churchId}))`;
  const last = await tx.member.findFirst({ where: { churchId }, orderBy: { number: 'desc' } });
  const next = last ? Number(last.number.slice(1)) + 1 : 1;
  return `M${String(next).padStart(5, '0')}`;
}

/**
 * Gives a verified account its place in the membership register. Call only once the person has
 * proved they own the address. A single unclaimed record with that email is linked; with none, a
 * PENDING record is created for staff to review. Anything ambiguous (a shared, archived or already
 * claimed address) is left for an administrator.
 */
export async function ensureMemberRecord(tx: Prisma.TransactionClient, userId: string) {
  const user = await tx.user.findUniqueOrThrow({
    where: { id: userId },
    include: { member: true, roles: true },
  });
  if (user.member || !user.roles.some((r) => r.role === 'MEMBER')) return 'skipped';

  const matches = await tx.member.findMany({
    where: { churchId: user.churchId, email: user.email },
    take: 2,
  });
  const [match] = matches;
  if (match) {
    if (matches.length > 1 || match.userId || match.status === 'ARCHIVED') return 'skipped';
    await tx.member.update({ where: { id: match.id }, data: { userId } });
    return 'linked';
  }

  const [firstName = user.name, ...rest] = user.name.trim().split(/\s+/);
  const member = await tx.member.create({
    data: {
      churchId: user.churchId,
      userId,
      number: await nextMemberNumber(tx, user.churchId),
      firstName,
      lastName: rest.join(' '),
      email: user.email,
      status: 'PENDING',
    },
  });
  await tx.membershipHistory.create({
    data: { memberId: member.id, toStatus: 'PENDING', actorId: userId },
  });
  return 'created';
}
