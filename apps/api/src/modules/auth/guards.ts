import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { type Permission, ROLE_PERMISSIONS, type Role } from '@churchconnect/shared';
import type { AuthUser } from '@churchconnect/types';
import type { Request } from 'express';
import type { Env } from '../../config/env';
import { PrismaService } from '../../database/prisma.service';
import { COOKIES } from './cookies';
import { isSignedCsrfToken, safeEqual } from './crypto';

export interface CurrentAuth extends AuthUser {
  churchId: string;
  sessionId: string;
}
type AuthedRequest = Request & { auth?: CurrentAuth };

export const Public = () => SetMetadata('public', true);
export const RequirePermissions = (...permissions: Permission[]) =>
  SetMetadata('permissions', permissions);
export const Auth = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthedRequest>().auth,
);

export const permissionsFor = (roles: string[]): Permission[] => [
  ...new Set(roles.flatMap((role) => ROLE_PERMISSIONS[role as Role] ?? [])),
];

/** Every state-changing request needs an allowed Origin and a matching signed CSRF token. */
@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(private readonly config: ConfigService<Env, true>) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return true;

    const allowed = [
      this.config.get('FRONTEND_URL', { infer: true }),
      new URL(this.config.get('API_PUBLIC_URL', { infer: true })).origin,
    ];
    const header = req.headers['x-csrf-token'];
    const cookie = req.cookies?.[COOKIES.csrf] as string | undefined;

    if (
      !allowed.includes(req.headers.origin ?? '') ||
      typeof header !== 'string' ||
      !cookie ||
      !safeEqual(header, cookie) ||
      !isSignedCsrfToken(header, this.config.get('CSRF_SECRET', { infer: true }))
    ) {
      throw new ForbiddenException('Your page is out of date. Refresh it and try again.');
    }
    return true;
  }
}

/** Authenticates by cookie, then checks permissions against the database, not the token. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>('public', targets)) return true;

    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const token = req.cookies?.[COOKIES.access] as string | undefined;
    const claims = token
      ? await this.jwt
          .verifyAsync<{ sub: string; sid: string }>(token, { algorithms: ['HS256'] })
          .catch(() => null)
      : null;

    const session = claims
      ? await this.prisma.refreshSession.findFirst({
          where: {
            id: claims.sid,
            userId: claims.sub,
            revokedAt: null,
            expiresAt: { gt: new Date() },
            user: { status: 'ACTIVE' },
          },
          include: { user: { include: { roles: true } } },
        })
      : null;
    if (!session) throw new UnauthorizedException('Sign in to continue.');

    const { user } = session;
    const roles = user.roles.map((r) => r.role);
    req.auth = {
      id: user.id,
      email: user.email,
      name: user.name,
      churchId: user.churchId,
      sessionId: session.id,
      roles,
      permissions: permissionsFor(roles),
    };

    const required = this.reflector.getAllAndOverride<Permission[]>('permissions', targets) ?? [];
    if (!required.every((p) => req.auth!.permissions.includes(p))) {
      throw new ForbiddenException('You do not have permission to perform this action.');
    }
    return true;
  }
}
