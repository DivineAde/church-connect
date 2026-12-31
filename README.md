# ChurchConnect

Church management and community engagement platform. **Current state: Phase 7 (platform).**
Members, visitors, departments, attendance, events, announcements, prayer, counselling, welfare,
volunteering, reports and notifications, plus a public church website, church settings, private
file uploads, account management and an audit log. Deployment (Phase 8) has not been done.

The public church website is at `/church`; fill it in under **Church settings** after signing in.
The page at `/` describes the ChurchConnect product itself.

Guests register at `/visit` and send prayer requests at `/pray`. Requests for help go to `/help`. Members check in by scanning the code on an attendance session.
An account is linked to a member record when its verified email matches exactly one member.

## Requirements

- Node.js 22.12 or newer
- pnpm 10.28 (`corepack enable`)
- Docker, for local PostgreSQL (or your own PostgreSQL 16)

## Setup

```bash
pnpm install
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
# In apps/api/.env set JWT_ACCESS_SECRET and CSRF_SECRET (openssl rand -hex 32),
# and SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (12+ characters) for the first administrator.
docker compose up -d
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm db:demo   # optional: made-up members, visitors, events and requests to explore with
pnpm dev
```

| Service    | Address                             |
| ---------- | ----------------------------------- |
| Web        | http://localhost:3000               |
| API health | http://localhost:4000/api/v1/health |
| API docs   | http://localhost:4000/api/docs      |

## Commands

| Command                                | Does                                    |
| -------------------------------------- | --------------------------------------- |
| `pnpm build`                           | Builds packages and both apps           |
| `pnpm lint`, `pnpm typecheck`          | Static checks                           |
| `pnpm test`                            | Unit tests                              |
| `pnpm test:e2e`                        | API tests; needs a migrated database    |
| `pnpm --filter @churchconnect/web e2e` | Browser and accessibility tests (below) |
| `pnpm format`                          | Prettier                                |

## Browser tests

Build first, migrate and seed the database, then:

```bash
pnpm --filter @churchconnect/web exec playwright install chromium
E2E_ADMIN_EMAIL=... E2E_ADMIN_PASSWORD=... pnpm --filter @churchconnect/web e2e
```

They start both built apps, so use a test database: they add and remove content.

## Layout

```
apps/api              NestJS API, Prisma schema and migrations
apps/web              Next.js app
packages/shared       Roles, permissions, pagination, formatting
packages/types        API response contracts
packages/api-client   Typed API client
packages/ui           Shared buttons, fields, cards, badges, skeletons
packages/*-config     Shared TypeScript and ESLint settings
```

See `docs/authentication.md` for sessions, email and permissions. Email goes over SMTP (Brevo) or through Resend. With neither,
verification and reset links are printed in the API console.

## API conventions

- All routes are under `/api/v1`.
- Success: `{ success, message, data, meta? }`. Return `new Result(data, message, meta)` to set them.
- Failure: `{ success: false, message, code, errors, requestId }`. Validation failures are 422.
- List queries extend `PaginationQueryDto` (maximum page size 100).
- Request bodies, headers and query strings are not logged.

## Deployment (not yet performed or tested)

See [docs/deployment.md](docs/deployment.md) for Vercel, Render, Neon, Brevo and file storage,
with no custom domain.

## Troubleshooting

- `Invalid environment variables`: the message names each one. Check `apps/api/.env`.
- Web says the server cannot be reached: the API is not running, or `FRONTEND_URL` differs from
  the address in your browser.
- `prisma generate` or `migrate` cannot download engines: allow `binaries.prisma.sh`.
