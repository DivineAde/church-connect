/**
 * One-off catch-up for accounts verified before registration started creating member records.
 * Links or creates a PENDING record for each. Safe to run again.
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { ensureMemberRecord } from '../src/modules/members/account-link';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const users = await prisma.user.findMany({
    where: {
      status: 'ACTIVE',
      emailVerifiedAt: { not: null },
      member: null,
      roles: { some: { role: 'MEMBER' } },
    },
    orderBy: { createdAt: 'asc' },
    select: { id: true },
  });
  const count = { created: 0, linked: 0, skipped: 0 };
  for (const { id } of users) {
    count[await prisma.$transaction((tx) => ensureMemberRecord(tx, id))]++;
  }
  console.log(
    `Pending records created: ${count.created}. Existing records linked: ${count.linked}. ` +
      `Left for staff (shared or archived email): ${count.skipped}.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
