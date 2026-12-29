import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Role } from '@churchconnect/shared';
import type { UserSummary } from '@churchconnect/types';
import type { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
import { PrismaService } from '../../database/prisma.service';
import type { Prisma } from '../../generated/prisma/client';
import { AuthService, hashPassword } from '../auth/auth.service';
import { randomToken } from '../auth/crypto';
import { type CurrentAuth, permissionsFor } from '../auth/guards';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
  ) {}

  async list(churchId: string, query: PaginationQueryDto) {
    const where: Prisma.UserWhereInput = {
      churchId,
      ...(query.search && {
        OR: [
          { name: { contains: query.search, mode: 'insensitive' } },
          { email: { contains: query.search, mode: 'insensitive' } },
        ],
      }),
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        include: { roles: true },
        orderBy: [{ createdAt: query.sortOrder }, { id: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.user.count({ where }),
    ]);
    const items: UserSummary[] = rows.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      verified: Boolean(u.emailVerifiedAt),
      active: u.status === 'ACTIVE',
      roles: u.roles.map((r) => r.role),
    }));
    return { items, total };
  }

  /** Nobody may change an account that holds, or would hold, more access than they do. */
  private async target(actor: CurrentAuth, userId: string, newRoles: Role[] = []) {
    if (userId === actor.id) {
      throw new ForbiddenException('You cannot change your own roles or access.');
    }
    // Scoped by church, so another church's user is simply not found.
    const user = await this.prisma.user.findFirst({
      where: { id: userId, churchId: actor.churchId },
      include: { roles: true },
    });
    if (!user) throw new NotFoundException('That user was not found.');
    this.requireLevel(actor, [...newRoles, ...user.roles.map((r) => r.role as Role)]);
    return user;
  }

  private requireLevel(actor: CurrentAuth, roles: Role[]) {
    if (actor.roles.includes('SUPER_ADMIN')) return;
    if (
      roles.includes('SUPER_ADMIN') ||
      permissionsFor(roles).some((p) => !actor.permissions.includes(p))
    ) {
      throw new ForbiddenException('Those roles need a higher level of access to change.');
    }
  }

  private log(actor: CurrentAuth, action: string, targetId: string) {
    return this.prisma.auditLog.create({
      data: { churchId: actor.churchId, actorId: actor.id, action, targetId },
    });
  }

  async setRoles(actor: CurrentAuth, userId: string, roles: Role[]) {
    await this.target(actor, userId, roles);
    await this.prisma.$transaction([
      this.prisma.userRole.deleteMany({ where: { userId } }),
      this.prisma.userRole.createMany({ data: roles.map((role) => ({ userId, role })) }),
      this.log(actor, 'users.roles_changed', userId),
    ]);
  }

  async invite(actor: CurrentAuth, dto: { name: string; email: string; roles: Role[] }) {
    this.requireLevel(actor, dto.roles);
    const email = dto.email.trim().toLowerCase();
    if (await this.prisma.user.findUnique({ where: { email } })) {
      throw new ConflictException('An account with this email already exists.');
    }
    // A password nobody knows, until the invitation link is used.
    const passwordHash = await hashPassword(randomToken());
    await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          churchId: actor.churchId,
          email,
          name: dto.name,
          passwordHash,
          roles: { create: dto.roles.map((role) => ({ role })) },
        },
      });
      await tx.auditLog.create({
        data: {
          churchId: actor.churchId,
          actorId: actor.id,
          action: 'users.invited',
          targetId: user.id,
        },
      });
      await this.auth.invite(tx, user);
    });
  }

  private endSessions(userId: string) {
    return this.prisma.refreshSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async setActive(actor: CurrentAuth, userId: string, active: boolean) {
    await this.target(actor, userId);
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { status: active ? 'ACTIVE' : 'DEACTIVATED' },
      }),
      ...(active ? [] : [this.endSessions(userId)]),
      this.log(actor, active ? 'users.activated' : 'users.deactivated', userId),
    ]);
  }

  async revokeSessions(actor: CurrentAuth, userId: string) {
    await this.target(actor, userId);
    await this.prisma.$transaction([
      this.endSessions(userId),
      this.log(actor, 'users.sessions_revoked', userId),
    ]);
  }

  /** Sign-ins and account changes only; pastoral and welfare entries are never included. */
  async activity(actor: CurrentAuth, userId: string) {
    const rows = await this.prisma.auditLog.findMany({
      where: {
        churchId: actor.churchId,
        AND: [
          { OR: [{ actorId: userId }, { targetId: userId }] },
          { OR: [{ action: { startsWith: 'auth.' } }, { action: { startsWith: 'users.' } }] },
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    return rows.map((r) => ({ id: r.id, action: r.action, at: r.createdAt }));
  }
}
