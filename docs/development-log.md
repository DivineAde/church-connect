# Development log

## Phase 1: foundation (28 December 2026)

### Implemented

- pnpm and Turborepo monorepo; shared, types, api-client and config packages.
- API: validated environment, Prisma with PostgreSQL, standard responses and errors, request ids,
  JSON logging, Helmet, CORS, rate limiting, health checks, Swagger.
- Web: Next.js app, design tokens, self-hosted font, query provider, toasts, status page.
- CI workflow, Dependabot, Docker Compose.

### Database

`20261228000000_init`: `churches`, `church_settings`.

### Endpoints

`GET /api/v1/health`, `/health/live`, `/health/ready`; docs at `/api/docs`.

### Verified locally

Lint, typecheck, format, 8 unit tests, 3 API tests against PostgreSQL 16, production build of both
apps, both apps started and talking to each other.

### Outstanding

- **The migration SQL was written by hand** because Prisma's engine could not be downloaded in the
  build environment. It applies cleanly, but Prisma has not compared it with the schema. CI does so;
  locally, `pnpm db:migrate` should report no changes.
- The CI workflow has not run on GitHub.
- Docker Compose has not been run.
- Phase 1 has no CSRF protection, because there are no cookies or state-changing routes yet.

### Decisions

- NestJS 11 (12 is ESM only), TypeScript 5.9, Prisma 7, ESLint 9: compatible, supported lines.
- Validation failures use status 422.
- Rate limit counters are in memory until more than one API instance runs; Redis comes with the
  email queue.
- The API uses class-validator for requests and Zod for environment variables.

## Phase 2: accounts and design system (28 December 2026)

### Implemented

Authentication, rotating sessions, CSRF, permissions, user role management, email outbox,
`packages/ui`, ChurchConnect landing page, privacy notice (draft), account screens.

### Database

`20261228010000_auth`: users, user_roles, refresh_sessions, account_tokens, audit_logs,
email_deliveries. Hand-written, like the first migration.

### Endpoints

See `authentication.md`; plus `GET /users`, `PUT /users/:id/roles`.

### Verified locally

Lint, typecheck, format, unit tests, API security tests, production build, and a Chrome run of
register, verify, sign in, silent refresh, sign out, role assignment.

### Outstanding

- Not included: invitations, account deactivation screen, email change, MFA, React Email
  templates, frontend component tests, a committed Playwright suite, terms of service.
- Email sending through Resend is untested (no key). CI, Docker and deployment have not run.

### Decisions

- The landing page is about the ChurchConnect product. RCCG Faith City is only the seeded church.
- Roles are a table of user-to-role; the role-to-permission map is code, not database rows.
- Email verification and reset tokens share one table with a type column.
- The verify link needs a button press, so mail scanners do not consume it.

## Phase 3: church administration (28 December 2026)

### Implemented

Members (search, history, archive, CSV import and export), visitors (public form, assignment,
follow-up, conversion), departments, attendance with QR check-in, events with registration and
reminders, announcements with optional email, member overview.

### Database

`20261228020000_administration`. Hand-written and applied with psql; not verified by Prisma.

### Endpoints

`/members`, `/visitors`, `/departments`, `/attendance`, `/events`, `/announcements`.
The full list is in Swagger at `/api/docs`.

### Verified locally

Lint, typecheck, format, unit tests, API tests, production build, dependency audit, and a Chrome
run through the administrator journeys, successful QR link check-in and 390px layouts.

### Outstanding

- Profile photos, event images and attachments (file storage, Phase 7).
- Family and fellowship links, announcements to one member, month calendar, bulk actions.
- Report exports and charts, notification preferences (Phase 6).
- Screens for leader, officer and usher roles were not clicked through; their rules are tested
  at the API. No committed frontend or Playwright tests. CI, Docker, deployment and email
  delivery have not run.

## Phase 4: pastoral care (28 December 2026)

### Implemented

Prayer requests (signed-in, anonymous, public), assignment and statuses; counselling requests,
counsellor assignment, confirm, propose another time, accept, reschedule, decline, cancel,
complete, clash check, 24-hour reminder, confidential history.

### Database

`20261228030000_pastoral`: prayer_requests, counselling_requests, index on audit_logs.targetId.
Hand-written and applied with psql; not verified by Prisma.

### Endpoints

`/prayer-requests`, `/counselling`. See Swagger at `/api/docs`.

### Verified locally

Lint, typecheck, format, unit tests, 19 API tests, production build, dependency audit, and a
Chrome run as guest, member, pastor, prayer team member and counsellor.

### Outstanding

- No calendar grid or counsellor availability settings; the schedule is a list.
- No retention or deletion rules for pastoral records; the church must decide them.
- Field-level encryption is not implemented.
- Decline, cancel, ask-for-another-time and complete were not clicked through in the browser.
- CI, Docker, deployment and email delivery have not run.

## Phase 5: community and volunteers (29 December 2026)

### Implemented

Welfare requests (signed-in and public), assignment, verification, approval, resolution, internal
notes, counts by status and type, optional retention. Volunteer registration and approval,
opportunities with places and clash checks, sign-up and scheduling, reminders, attendance,
service hours and CSV export.

### Database

`20261229010000_community`: welfare_requests, welfare_notes, volunteer_profiles,
volunteer_opportunities, volunteer_shifts. Hand-written and applied with psql.

### Endpoints

`/welfare`, `/volunteers`. See Swagger at `/api/docs`.

### Verified locally

Lint, typecheck, format, unit tests, 21 API tests, production build, dependency audit, and a Chrome
run of the welfare and volunteer journeys.

### Outstanding

- Supporting documents for welfare requests need file storage (Phase 7).
- Event assignment: opportunities are not linked to events.
- Retention is off until `WELFARE_RETENTION_MONTHS` is set.
- Reject, withdraw, pause, cancel shift and leader-led scheduling were not clicked through.
- CI, Docker, deployment and email delivery have not run.

## Phase 6: analytics and notifications (29 December 2026)

Reports dashboard (server-side aggregates, date, department and event filters, period comparison,
CSV and print), in-app notifications with read state and email preferences, welcome email, HTML
email template, delivery status and retry. Background work is a database outbox with interval
workers; Redis and BullMQ are not used.

Migration `20261229020000_notifications`, hand-written.

The email template is a plain React component. The React Email packages were dropped: the
component packages are deprecated and the renderer pulls in a library with open advisories.

Outstanding: no live update of the unread count (it refreshes on navigation), no programme-specific
comparison chart beyond event registrations, Resend untested.

## Phase 7: platform (29 December 2026)

Public church website (`/church`), terms page, church settings and website content, private file
uploads, own-profile editing, account invitations, deactivation and session revocation, audit log,
security headers, and Playwright journeys with axe accessibility scans (added to CI).

Migration `20261229030000_content_files`, hand-written.

### Verified locally

Lint, typecheck, format, unit tests, 27 API tests, production build, and 7 browser tests in Chrome
(every public and administrator screen at desktop and 390px wide).

### Outstanding

- S3 storage has not run against a real bucket; only local disk has.
- Uploads are checked for type and size, not scanned for malware.
- The church time zone is fixed at Africa/Lagos.
- The website follows changes within about a minute (page data is cached).
- Department-leader and member views of attachments were not clicked through.
- Performance: no load test or Lighthouse run.
- Privacy notice and terms are drafts for the church to approve.

## Hosting on two free domains, and Brevo SMTP (29 December 2026)

The web app forwards `/api/v1` to the API so cookies stay first-party, and passes each visitor's
address with a shared secret so rate limits are not shared. Email can go over SMTP; Resend remains.
All 7 browser tests passed through the forwarding setup locally. Not run: Vercel, Render, Neon,
Brevo, a real S3 bucket, or `prisma migrate deploy` against these migrations.

## Interface redesign (30 December 2026)

Every web screen rebuilt to the samples supplied: square page sections with rounded controls and cards, a logo with no backing shape,
Satoshi type, scroll animations on the public pages, two-panel sign-in and public forms, and a
dashboard with a grouped, collapsible sidebar, page search, stat cards, tables that stack on phones
and two-column record pages. No API, permission or database change. New dependency: `lucide-react`.

- Satoshi loads from Fontshare's stylesheet; the font files are not kept in the repository. Figtree
  stands in if it cannot load.
- The landing page holds no invented reviews, prices, client logos or photographs. The dashboard
  picture on it is a drawing with sample figures.
- Account lists five sessions until asked for all, and names each device briefly.
- The theme toggle and avatar stack in the dashboard sample are not reproduced: there is no dark
  theme or live presence behind them.

### Verified locally

Format, lint, typecheck, unit and API tests, production build and the 7 browser tests. Record pages,
dialogs, menus and the phone drawer were also checked with axe and by eye.

### Outstanding

- Satoshi itself was not seen: the build machine cannot reach Fontshare, so screenshots show Figtree.
- Not tried on a physical phone, or in Safari or Firefox.
- Member, usher and other limited-role views were not looked at individually after the redesign.
