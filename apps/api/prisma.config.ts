import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx prisma/seed.ts' },
  // Left empty when unset so that `prisma generate` works without a database.
  datasource: { url: process.env.DIRECT_URL || process.env.DATABASE_URL || '' },
});
