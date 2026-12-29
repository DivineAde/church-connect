import { z } from 'zod';

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, 'must be a PostgreSQL URL'),
    FRONTEND_URL: z.url().refine((v) => new URL(v).origin === v, 'must be an origin, with no path'),
    API_PUBLIC_URL: z.url(),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'silent']).default('info'),
    JWT_ACCESS_SECRET: z.string().min(32),
    CSRF_SECRET: z.string().min(32),
    ACCESS_TOKEN_TTL_MINUTES: z.coerce.number().int().min(1).max(60).default(10),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(7),
    COOKIE_DOMAIN: z.string().optional(),
    COOKIE_SECURE: z
      .enum(['true', 'false'])
      .default('false')
      .transform((v) => v === 'true'),
    CHURCH_SLUG: z.string().default('faith-city'),
    // Email goes over SMTP (for example Brevo) when SMTP_HOST is set, otherwise through Resend.
    SMTP_HOST: z.string().optional(),
    // 2525 by default: free Render services block 25, 465 and 587.
    SMTP_PORT: z.preprocess(
      (v) => v || undefined,
      z.coerce.number().int().positive().default(2525),
    ),
    SMTP_USER: z.string().optional(),
    SMTP_PASSWORD: z.string().optional(),
    RESEND_API_KEY: z.string().optional(),
    EMAIL_FROM: z.string().optional(),
    // Shared with the web app's proxy, so rate limits see each visitor.
    PROXY_SECRET: z.preprocess((v) => v || undefined, z.string().min(32).optional()),
    // Uploads go to S3-compatible storage when a bucket is set, otherwise to UPLOAD_DIR.
    S3_BUCKET: z.string().optional(),
    S3_REGION: z.string().default('auto'),
    S3_ENDPOINT: z.url().optional(),
    S3_ACCESS_KEY_ID: z.string().optional(),
    S3_SECRET_ACCESS_KEY: z.string().optional(),
    UPLOAD_DIR: z.string().optional(),
    // Unset keeps everything. Set once the church has agreed a retention period.
    WELFARE_RETENTION_MONTHS: z.coerce.number().int().min(1).optional(),
  })
  .superRefine((env, context) => {
    const require = (ok: unknown, path: string, message: string) => {
      if (!ok) context.addIssue({ code: 'custom', path: [path], message });
    };
    if (env.SMTP_HOST) {
      require(env.SMTP_USER, 'SMTP_USER', 'is required with SMTP_HOST');
      require(env.SMTP_PASSWORD, 'SMTP_PASSWORD', 'is required with SMTP_HOST');
    }
    if (env.NODE_ENV !== 'production') return;
    require(env.S3_BUCKET ||
      env.UPLOAD_DIR, 'S3_BUCKET', 'or UPLOAD_DIR is required in production');
    require(env.COOKIE_SECURE, 'COOKIE_SECURE', 'must be true in production');
    require(env.SMTP_HOST ||
      env.RESEND_API_KEY, 'SMTP_HOST', 'or RESEND_API_KEY is required in production');
    require(env.EMAIL_FROM, 'EMAIL_FROM', 'is required in production');
  });

export type Env = z.infer<typeof schema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const result = schema.safeParse(raw);
  if (!result.success) {
    // Names and reasons only: values may be secrets.
    const problems = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid environment variables\n${problems.join('\n')}`);
  }
  return result.data;
}
