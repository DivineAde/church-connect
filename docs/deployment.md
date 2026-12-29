# Deploying without a domain: Vercel (web) and Render (API)

Not yet performed. These steps come from the code and the providers' published limits.

`*.vercel.app` and `*.onrender.com` are unrelated sites, so browsers would block the API's sign-in
cookies. The web app therefore forwards `/api/v1/*` to Render (see `apps/web/next.config.ts`), and
the browser only ever talks to the Vercel address. Leave `COOKIE_DOMAIN` unset.

## Before you start

Put the code in a private GitHub repository. Make three secrets, each different
(`openssl rand -hex 32`): `JWT_ACCESS_SECRET`, `CSRF_SECRET`, `PROXY_SECRET`.

## 1. Database: Neon

Render's free database is deleted after 30 days, so use Neon. Create a project in Frankfurt and
copy both connection strings: the pooled one (`DATABASE_URL`) and the direct one (`DIRECT_URL`).

## 2. File storage

A free Render service loses its disk on every redeploy. Create a **private** bucket with any
S3-compatible provider (Backblaze B2 has a free tier) and note the endpoint, region, bucket name,
key ID and secret.

## 3. Email: Brevo

1. Create an account and add your sender under Senders (Brevo emails it a code).
2. Under SMTP & API, copy the SMTP login and create an **SMTP key** (not an API key).

Free Render services block ports 25, 465 and 587, so keep `SMTP_PORT=2525`. Without your own
domain, Brevo replaces a Gmail-style From address with a `@brevosend.com` one, and some mail may
land in spam. The free plan sends 300 emails a day.

## 4. API: Render

New Web Service, from the repository, region Frankfurt, root directory empty.

- Build command:
  `pnpm install --frozen-lockfile --prod=false && pnpm exec turbo build --filter=@churchconnect/api && pnpm --filter @churchconnect/api prisma:migrate:deploy && pnpm --filter @churchconnect/api prisma:seed`
- Start command: `pnpm --filter @churchconnect/api start:prod`
- Health check path: `/api/v1/health/ready`

| Variable                                                                            | Value                                            |
| ----------------------------------------------------------------------------------- | ------------------------------------------------ |
| `NODE_VERSION`                                                                      | `22`                                             |
| `NODE_ENV`                                                                          | `production`                                     |
| `DATABASE_URL`, `DIRECT_URL`                                                        | from Neon                                        |
| `FRONTEND_URL`                                                                      | `https://YOUR-APP.vercel.app`, no trailing slash |
| `API_PUBLIC_URL`                                                                    | `https://YOUR-API.onrender.com`                  |
| `JWT_ACCESS_SECRET`, `CSRF_SECRET`, `PROXY_SECRET`                                  | your secrets                                     |
| `COOKIE_SECURE`                                                                     | `true`                                           |
| `SMTP_HOST`                                                                         | `smtp-relay.brevo.com`                           |
| `SMTP_PORT`                                                                         | `2525`                                           |
| `SMTP_USER`, `SMTP_PASSWORD`                                                        | from Brevo                                       |
| `EMAIL_FROM`                                                                        | `RCCG Faith City <your-verified-address>`        |
| `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | from step 2                                      |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`                                           | first administrator, 12+ characters              |

After the first successful deploy, delete `SEED_ADMIN_PASSWORD`.

## 5. Web: Vercel

Import the repository with root directory `apps/web`.

- Build command: `pnpm --dir ../.. exec turbo build --filter=@churchconnect/web`

| Variable              | Value                           |
| --------------------- | ------------------------------- |
| `NEXT_PUBLIC_API_URL` | `/api/v1`                       |
| `API_ORIGIN`          | `https://YOUR-API.onrender.com` |
| `PROXY_SECRET`        | the same value as on Render     |
| `NEXT_PUBLIC_APP_URL` | `https://YOUR-APP.vercel.app`   |

If Vercel gives you a different address from the one you guessed, correct `FRONTEND_URL` on Render
and `NEXT_PUBLIC_APP_URL` on Vercel, then redeploy both. Sign-in works only on that one address,
not on preview deployments.

## 6. Check after deploying

- Sign in on a computer and on an iPhone.
- Register a test account and confirm the email arrives (look in spam).
- Upload a photo of about 4 MB. Vercel does not document a size limit for forwarded requests.
- Redeploy the API, then confirm the photo still opens.

## Free-tier behaviour

Render sleeps after 15 minutes without traffic and takes about a minute to wake, so the first visit
is slow. Queued email is retried only while it is awake.
