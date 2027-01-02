import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { SessionInfo } from '@churchconnect/types';
import * as argon2 from 'argon2';
import type { Env } from '../../config/env';
import { PrismaService } from '../../database/prisma.service';
import type { Prisma, TokenType, User } from '../../generated/prisma/client';
import { MailService } from '../mail/mail.service';
import type { ChangePasswordDto, LoginDto, RegisterDto, ResetPasswordDto } from './auth.dto';
import { randomToken, safeEqual, sha256 } from './crypto';

const MAX_FAILED_LOGINS = 5;
const LOCK_MS = 15 * 60_000;
/** A second tab may present the previous token just after rotation. */
const ROTATION_GRACE_MS = 10_000;

export const hashPassword = (password: string) => argon2.hash(password, { type: argon2.argon2id });
import { ensureMemberRecord } from '../members/account-link';

const RESEND_COOLDOWN_MS = 60_000;
const DAY_MS = 24 * 60 * 60_000;
/** Includes the one sent at registration. */
const DAILY_VERIFY_EMAILS = 5;

@Injectable()
export class AuthService {
  // Verified against when the email is unknown, so timing does not reveal who has an account.
  private readonly decoyHash = hashPassword(randomToken());

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly mail: MailService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async register(dto: RegisterDto) {
    const passwordHash = await hashPassword(dto.password);
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });

    if (existing) {
      // Same response either way; the owner of the address is told by email, but not repeatedly.
      const subject = 'You already have a ChurchConnect account';
      const recent = await this.prisma.emailDelivery.findFirst({
        where: {
          to: existing.email,
          subject,
          createdAt: { gt: new Date(Date.now() - RESEND_COOLDOWN_MS) },
        },
      });
      if (recent) return;
      await this.mail.queue(this.prisma, {
        to: existing.email,
        subject,
        body: `Someone tried to register with this email. Sign in, or reset your password:\n${this.link('/forgot-password')}`,
      });
      return;
    }

    const church = await this.prisma.church.findUniqueOrThrow({
      where: { slug: this.config.get('CHURCH_SLUG', { infer: true }) },
    });
    await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          churchId: church.id,
          email: dto.email,
          name: dto.name,
          passwordHash,
          roles: { create: { role: 'MEMBER' } },
        },
      });
      await this.sendVerification(tx, user);
      await this.audit(tx, user, 'auth.register');
    });
  }

  async resendVerification(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || user.emailVerifiedAt) return;
    await this.prisma.$transaction(async (tx) => {
      // Requests for one account take turns, so parallel clicks cannot slip past the limit.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${user.id}))`;
      const sent = await tx.accountToken.findMany({
        where: {
          userId: user.id,
          type: 'EMAIL_VERIFY',
          createdAt: { gt: new Date(Date.now() - DAY_MS) },
        },
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true },
      });
      const tooSoon = sent[0] && Date.now() - sent[0].createdAt.getTime() < RESEND_COOLDOWN_MS;
      // Nothing is reported back: a different answer would reveal which addresses have accounts.
      if (tooSoon || sent.length >= DAILY_VERIFY_EMAILS) return;
      await this.sendVerification(tx, user);
    });
  }

  async verifyEmail(token: string) {
    await this.prisma.$transaction(async (tx) => {
      const user = await this.consumeToken(tx, token, 'EMAIL_VERIFY');
      await tx.user.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date() } });
      await ensureMemberRecord(tx, user.id);
      await this.audit(tx, user, 'auth.email_verified');
      await this.mail.queue(tx, {
        to: user.email,
        subject: 'Welcome to ChurchConnect',
        body: `Your email is confirmed and your account is ready.\n${this.config.get('FRONTEND_URL', { infer: true })}/dashboard`,
      });
    });
  }

  async forgotPassword(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || user.status !== 'ACTIVE') return;
    await this.prisma.$transaction(async (tx) => {
      const token = await this.issueToken(tx, user.id, 'PASSWORD_RESET', 60);
      await this.mail.queue(tx, {
        to: user.email,
        subject: 'Reset your ChurchConnect password',
        body: `Choose a new password within one hour:\n${this.link('/reset-password', token)}\n\nIf you did not ask for this, ignore this email.`,
      });
    });
  }

  /** An invited person chooses their own password through a link valid for three days. */
  async invite(tx: Prisma.TransactionClient, user: User) {
    const token = await this.issueToken(tx, user.id, 'PASSWORD_RESET', 60 * 72);
    await this.mail.queue(tx, {
      to: user.email,
      subject: 'You are invited to ChurchConnect',
      body: `${user.name}, an account was created for you. Choose your password within three days:\n${this.link('/reset-password', token)}`,
    });
  }

  async resetPassword(dto: ResetPasswordDto) {
    const passwordHash = await hashPassword(dto.password);
    await this.prisma.$transaction(async (tx) => {
      const user = await this.consumeToken(tx, dto.token, 'PASSWORD_RESET');
      await tx.user.update({
        where: { id: user.id },
        data: {
          passwordHash,
          failedLogins: 0,
          lockedUntil: null,
          // Holding the reset link proves control of the address.
          emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
        },
      });
      if (!user.emailVerifiedAt) await ensureMemberRecord(tx, user.id);
      await this.revokeAll(tx, user.id);
      await this.audit(tx, user, 'auth.password_reset');
    });
  }

  async login(dto: LoginDto, userAgent?: string) {
    const invalid = () => new UnauthorizedException('The email or password is incorrect.');
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });

    if (!user) {
      await argon2.verify(await this.decoyHash, dto.password);
      throw invalid();
    }
    const locked = user.lockedUntil && user.lockedUntil > new Date();
    const matches = await argon2.verify(user.passwordHash, dto.password);
    // A locked account answers like a wrong password.
    if (locked) throw invalid();

    if (!matches) {
      const { failedLogins } = await this.prisma.user.update({
        where: { id: user.id },
        data: { failedLogins: { increment: 1 } },
      });
      if (failedLogins >= MAX_FAILED_LOGINS) {
        await this.prisma.user.update({
          where: { id: user.id },
          data: { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MS) },
        });
        await this.audit(this.prisma, user, 'auth.locked');
      }
      await this.audit(this.prisma, user, 'auth.login_failed');
      throw invalid();
    }

    if (user.status !== 'ACTIVE') throw new ForbiddenException('This account is deactivated.');
    if (!user.emailVerifiedAt) {
      throw new ForbiddenException('Verify your email address before signing in.');
    }

    const secret = randomToken();
    const session = await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { failedLogins: 0, lockedUntil: null },
      });
      await this.audit(tx, user, 'auth.login');
      return tx.refreshSession.create({
        data: {
          userId: user.id,
          tokenHash: sha256(secret),
          userAgent: userAgent?.slice(0, 200),
          expiresAt: this.refreshExpiry(),
        },
      });
    });
    return this.tokens(user.id, session.id, secret);
  }

  async refresh(refreshToken: string | undefined) {
    const expired = () => new UnauthorizedException('Your session has ended. Sign in again.');
    const [sessionId, secret] = refreshToken?.split('.') ?? [];
    if (!sessionId || !secret || !/^[0-9a-f-]{36}$/.test(sessionId)) throw expired();

    const session = await this.prisma.refreshSession.findUnique({
      where: { id: sessionId },
      include: { user: true },
    });
    if (
      !session ||
      session.revokedAt ||
      session.expiresAt <= new Date() ||
      session.user.status !== 'ACTIVE'
    ) {
      throw expired();
    }

    const presented = sha256(secret);
    if (!safeEqual(presented, session.tokenHash)) {
      const justRotated =
        session.previousHash === presented &&
        Date.now() - (session.rotatedAt?.getTime() ?? 0) < ROTATION_GRACE_MS;
      if (justRotated) throw new ConflictException('The session was just renewed. Retry.');

      // An old token came back: treat the session as stolen.
      await this.prisma.refreshSession.update({
        where: { id: session.id },
        data: { revokedAt: new Date() },
      });
      await this.audit(this.prisma, session.user, 'auth.refresh_reuse', session.id);
      throw expired();
    }

    const next = randomToken();
    // Compare-and-swap: of two simultaneous requests, only one rotates.
    const rotated = await this.prisma.refreshSession.updateMany({
      where: { id: session.id, tokenHash: presented, revokedAt: null },
      data: {
        tokenHash: sha256(next),
        previousHash: presented,
        rotatedAt: new Date(),
        lastUsedAt: new Date(),
        expiresAt: this.refreshExpiry(),
      },
    });
    if (!rotated.count) throw new ConflictException('The session was just renewed. Retry.');
    return this.tokens(session.userId, session.id, next);
  }

  async logout(refreshToken: string | undefined) {
    const [sessionId, secret] = refreshToken?.split('.') ?? [];
    if (!sessionId || !secret || !/^[0-9a-f-]{36}$/.test(sessionId)) return;
    await this.prisma.refreshSession.updateMany({
      where: { id: sessionId, tokenHash: sha256(secret), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async sessions(userId: string, currentId: string): Promise<SessionInfo[]> {
    const rows = await this.prisma.refreshSession.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { lastUsedAt: 'desc' },
      take: 50,
    });
    return rows.map((s) => ({
      id: s.id,
      userAgent: s.userAgent,
      createdAt: s.createdAt.toISOString(),
      lastUsedAt: s.lastUsedAt.toISOString(),
      current: s.id === currentId,
    }));
  }

  async revokeSession(userId: string, sessionId: string) {
    const result = await this.prisma.refreshSession.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (!result.count) throw new NotFoundException('That session was not found.');
  }

  revokeOtherSessions(userId: string, keepId: string) {
    return this.revokeAll(this.prisma, userId, keepId);
  }

  async changePassword(userId: string, sessionId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!(await argon2.verify(user.passwordHash, dto.currentPassword))) {
      throw new BadRequestException('Your current password is incorrect.');
    }
    const passwordHash = await hashPassword(dto.newPassword);
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: userId }, data: { passwordHash } });
      await this.revokeAll(tx, userId, sessionId);
      await this.audit(tx, user, 'auth.password_changed');
    });
  }

  private revokeAll(tx: Prisma.TransactionClient, userId: string, keepId?: string) {
    return tx.refreshSession.updateMany({
      where: { userId, revokedAt: null, ...(keepId && { id: { not: keepId } }) },
      data: { revokedAt: new Date() },
    });
  }

  private async tokens(userId: string, sessionId: string, secret: string) {
    return {
      access: await this.jwt.signAsync({ sub: userId, sid: sessionId }),
      refresh: `${sessionId}.${secret}`,
    };
  }

  private refreshExpiry() {
    const days = this.config.get('REFRESH_TOKEN_TTL_DAYS', { infer: true });
    return new Date(Date.now() + days * 86_400_000);
  }

  private async issueToken(
    tx: Prisma.TransactionClient,
    userId: string,
    type: TokenType,
    minutes: number,
  ) {
    const token = randomToken();
    await tx.accountToken.updateMany({
      where: { userId, type, usedAt: null },
      data: { usedAt: new Date() },
    });
    await tx.accountToken.create({
      data: {
        userId,
        type,
        tokenHash: sha256(token),
        expiresAt: new Date(Date.now() + minutes * 60_000),
      },
    });
    return token;
  }

  private async consumeToken(tx: Prisma.TransactionClient, token: string, type: TokenType) {
    const where = { tokenHash: sha256(token), type, usedAt: null, expiresAt: { gt: new Date() } };
    const record = await tx.accountToken.findFirst({ where, include: { user: true } });
    const used = record
      ? await tx.accountToken.updateMany({ where, data: { usedAt: new Date() } })
      : null;
    if (!record || !used?.count) {
      throw new BadRequestException('This link is invalid or has expired. Request a new one.');
    }
    return record.user;
  }

  private async sendVerification(tx: Prisma.TransactionClient, user: User) {
    const token = await this.issueToken(tx, user.id, 'EMAIL_VERIFY', 60 * 24);
    await this.mail.queue(tx, {
      to: user.email,
      subject: 'Verify your email for ChurchConnect',
      body: `Welcome, ${user.name}. Confirm your email address within 24 hours:\n${this.link('/verify-email', token)}`,
    });
  }

  /** Tokens go in the fragment, which browsers never send to servers or referrers. */
  private link(path: string, token?: string) {
    const url = `${this.config.get('FRONTEND_URL', { infer: true })}${path}`;
    return token ? `${url}#token=${token}` : url;
  }

  private audit(tx: Prisma.TransactionClient, user: User, action: string, targetId?: string) {
    return tx.auditLog.create({
      data: { churchId: user.churchId, actorId: user.id, action, targetId },
    });
  }
}
