# ChurchConnect

Church management and community engagement for one parish: members, visitors, attendance, events,
pastoral care and a public church website, in one private system.

![The ChurchConnect home page](docs/images/landing.webp)

## What it does

| Area        | Included                                                                       |
| ----------- | ------------------------------------------------------------------------------ |
| People      | Member records, visitor registration and follow-up, departments                |
| Gatherings  | Attendance with QR check-in, events and registration, announcements            |
| Care        | Prayer requests, counselling appointments, welfare requests                    |
| Serving     | Volunteer opportunities and approvals                                          |
| Oversight   | Reports, notifications, account management, audit log                          |
| Public site | Service times, events, sermons, outreach, leadership, contact and private help |

### The dashboard

![Dashboard overview with members, visitors and attendance](docs/images/dashboard.webp)

Sample data throughout: none of the people or figures in these pictures are real.

### The parish website

Anyone can visit `/church`. Its words, service times, colour and logo come from **Church settings**.

![Parish website home page](docs/images/parish.webp)

### Day to day

| QR check-in                                                          | Visitor follow-up                                        |
| -------------------------------------------------------------------- | -------------------------------------------------------- |
| ![Attendance session QR code](apps/web/public/shots/session-qr.webp) | ![Visitor follow-up](apps/web/public/shots/visitor.webp) |

| Events                                       | Reports                                        |
| -------------------------------------------- | ---------------------------------------------- |
| ![Events](apps/web/public/shots/events.webp) | ![Reports](apps/web/public/shots/reports.webp) |

## Built with

- **Web:** Next.js 16 (App Router), React 19, Tailwind CSS 4, TanStack Query
- **API:** NestJS 11, Prisma 7, PostgreSQL 16
- **Repository:** pnpm workspaces and Turborepo, TypeScript throughout
- **Testing:** unit tests, API end-to-end tests, Playwright with axe accessibility checks

```mermaid
flowchart LR
  B[Browser] --> W[Next.js web app]
  W -->|/api/v1| A[NestJS API]
  A --> D[(PostgreSQL)]
  A --> F[Private file storage]
  A --> M[Email: SMTP or Resend]
```

## Getting started

You need Node.js 22.12 or newer, pnpm 10.28 (`corepack enable`) and Docker (or your own
PostgreSQL 16).

```bash
pnpm install
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

In `apps/api/.env` set:

- `DATABASE_URL` for your database (the Docker one is
  `postgresql://churchconnect:churchconnect@localhost:5432/churchconnect`)
- `JWT_ACCESS_SECRET` and `CSRF_SECRET`, each from `openssl rand -hex 32`
- `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` (12 characters or more) for the first administrator

Then:

```bash
docker compose up -d
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm db:demo   # optional, local only: made-up people, events and requests to explore
pnpm dev
```

| Service    | Address                             |
| ---------- | ----------------------------------- |
| Web        | http://localhost:3000               |
| API health | http://localhost:4000/api/v1/health |
| API docs   | http://localhost:4000/api/docs      |

Without an email provider configured, verification and reset links are printed in the API console.

## Commands

| Command                                | Does                                                  |
| -------------------------------------- | ----------------------------------------------------- |
| `pnpm dev`                             | Runs both apps                                        |
| `pnpm build`                           | Builds packages and both apps                         |
| `pnpm lint`, `pnpm typecheck`          | Static checks                                         |
| `pnpm test`                            | Unit tests                                            |
| `pnpm test:e2e`                        | API tests; needs a migrated database                  |
| `pnpm --filter @churchconnect/web e2e` | Browser and accessibility tests                       |
| `pnpm format`, `pnpm format:check`     | Prettier                                              |
| `pnpm db:link-members`                 | Gives older verified accounts a pending member record |

### Browser tests

Build first, then migrate and seed a **test** database, because the tests add and remove content.

```bash
pnpm --filter @churchconnect/web exec playwright install chromium
E2E_ADMIN_EMAIL=... E2E_ADMIN_PASSWORD=... pnpm --filter @churchconnect/web e2e
```

GitHub Actions runs the formatting, lint, type, unit, API, build and browser checks on every pull
request and on pushes to `main`.

## Repository layout

```
apps/api              NestJS API, Prisma schema and migrations
apps/web              Next.js app: product pages, parish website, dashboard
packages/shared       Roles, permissions, pagination, formatting
packages/types        API response contracts
packages/api-client   Typed API client
packages/ui           Shared buttons, fields, cards, badges, skeletons
packages/*-config     Shared TypeScript and ESLint settings
docs                  Authentication, deployment and development notes
```

## Roles and security

Roles: super admin, pastor, church admin, department leader, follow-up officer, prayer team member,
counsellor, welfare officer, usher, volunteer and member. The permission table is
`packages/shared/src/permissions.ts`, and the API checks it on every request.

- Sessions use cookies, not `localStorage`, with rotating refresh tokens and CSRF protection.
- Pastoral, counselling and welfare records are limited to the people caring for them.
- Uploaded files are private, except the church logo and images of published events.
- Request bodies, headers and query strings are not logged.
- Never commit `.env` files.

Details are in [docs/authentication.md](docs/authentication.md).

## API conventions

- All routes are under `/api/v1`.
- Success: `{ success, message, data, meta? }`.
- Failure: `{ success: false, message, code, errors, requestId }`. Validation failures are 422.
- List queries accept a page size of up to 100.

## Deployment

The web app runs on Vercel and the API on Render, with PostgreSQL, private file storage and SMTP
email. No custom domain is needed. Follow [docs/deployment.md](docs/deployment.md).

Without your own sending domain, some email may land in spam.

## Troubleshooting

| Problem                                      | Fix                                                                     |
| -------------------------------------------- | ----------------------------------------------------------------------- |
| `Invalid environment variables`              | The message names each one. Check `apps/api/.env`.                      |
| The web app cannot reach the server          | Start the API, and check `FRONTEND_URL` matches your browser's address. |
| `prisma generate` cannot download its engine | Allow access to `binaries.prisma.sh`.                                   |
