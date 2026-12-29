import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import * as argon2 from 'argon2';
import { PrismaClient } from '../src/generated/prisma/client';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const slug = process.env.CHURCH_SLUG || 'faith-city';
  const church = await prisma.church.upsert({
    where: { slug },
    update: {},
    create: { name: 'RCCG Faith City', slug, settings: { create: {} } },
  });
  console.log(`Church ready: ${church.name}`);

  const email = process.env.SEED_ADMIN_EMAIL?.toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) return;
  if (password.length < 12) throw new Error('SEED_ADMIN_PASSWORD needs at least 12 characters');

  // An existing account is left untouched, so re-seeding never resets a password.
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      churchId: church.id,
      email,
      name: 'Administrator',
      passwordHash: await argon2.hash(password, { type: argon2.argon2id }),
      emailVerifiedAt: new Date(),
      roles: { create: { role: 'SUPER_ADMIN' } },
    },
  });
  console.log(`Administrator ready: ${email}`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
