import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';
import type { Env } from '../../config/env';
import { PrismaService } from '../../database/prisma.service';
import type { NotificationCategory, Prisma } from '../../generated/prisma/client';
import { smtpOptions } from './smtp';
import { renderEmail } from './templates';

const MAX_ATTEMPTS = 5;
const STALE_MS = 5 * 60_000;

export interface Email {
  to: string;
  subject: string;
  body: string;
  /** Also records an in-app notice, and lets the recipient switch the email off. */
  notify?: { category: NotificationCategory; title: string; path: string };
}

@Injectable()
export class MailService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MailService.name);
  private timer?: NodeJS.Timeout;
  private busy = false;
  private smtp?: Transporter;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  /** Call inside the transaction that creates the thing being announced. */
  async queue(tx: Prisma.TransactionClient, { notify, ...email }: Email) {
    if (notify) {
      const user = await tx.user.findUnique({ where: { email: email.to } });
      if (user) {
        await tx.notification.create({ data: { userId: user.id, ...notify } });
        const preference = await tx.notificationPreference.findUnique({
          where: { userId_category: { userId: user.id, category: notify.category } },
        });
        if (preference?.email === false) return;
      }
    }
    await tx.emailDelivery.create({ data: email });
  }

  onModuleInit() {
    if (this.config.get('NODE_ENV', { infer: true }) === 'test') return;
    this.timer = setInterval(() => void this.deliverDue().catch(() => undefined), 3000);
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  async deliverDue() {
    if (this.busy) return;
    this.busy = true;
    try {
      const due = await this.prisma.emailDelivery.findMany({
        where: {
          OR: [
            { status: 'PENDING', nextAttemptAt: { lte: new Date() } },
            // Claimed by a worker that stopped before finishing.
            { status: 'SENDING', nextAttemptAt: { lte: new Date(Date.now() - STALE_MS) } },
          ],
        },
        orderBy: { createdAt: 'asc' },
        take: 10,
      });

      for (const email of due) {
        // Conditional update: only one instance wins the claim.
        const claimed = await this.prisma.emailDelivery.updateMany({
          where: { id: email.id, status: email.status, attempts: email.attempts },
          data: { status: 'SENDING', attempts: { increment: 1 }, nextAttemptAt: new Date() },
        });
        if (!claimed.count) continue;

        const attempts = email.attempts + 1;
        try {
          await this.send(email, email.id);
          // The body holds single-use links, so it is not kept once delivered.
          await this.prisma.emailDelivery.update({
            where: { id: email.id },
            data: { status: 'SENT', sentAt: new Date(), body: '' },
          });
        } catch {
          this.logger.warn({ emailId: email.id, attempts }, 'Email delivery failed');
          await this.prisma.emailDelivery.update({
            where: { id: email.id },
            data: {
              status: attempts >= MAX_ATTEMPTS ? 'FAILED' : 'PENDING',
              nextAttemptAt: new Date(Date.now() + 30_000 * 2 ** attempts),
            },
          });
        }
      }
    } finally {
      this.busy = false;
    }
  }

  private async send(email: Email, idempotencyKey: string) {
    const host = this.config.get('SMTP_HOST', { infer: true });
    if (host) {
      this.smtp ??= createTransport(
        smtpOptions({
          host,
          port: this.config.get('SMTP_PORT', { infer: true }),
          user: this.config.get('SMTP_USER', { infer: true })!,
          password: this.config.get('SMTP_PASSWORD', { infer: true })!,
        }),
      );
      await this.smtp.sendMail({
        from: this.config.get('EMAIL_FROM', { infer: true }),
        to: email.to,
        subject: email.subject,
        text: email.body,
        html: renderEmail(email.subject, email.body),
      });
      return;
    }
    const key = this.config.get('RESEND_API_KEY', { infer: true });
    if (!key) {
      // Development only: production start-up requires SMTP or a Resend key.
      process.stdout.write(`\n--- Email to ${email.to}: ${email.subject}\n${email.body}\n---\n`);
      return;
    }
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify({
        from: this.config.get('EMAIL_FROM', { infer: true }),
        to: email.to,
        subject: email.subject,
        text: email.body,
        html: renderEmail(email.subject, email.body),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`Resend responded ${response.status}`);
  }
}
