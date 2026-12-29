import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Response } from 'express';
import type { Env } from '../../config/env';

export const COOKIES = { access: 'cc_access', refresh: 'cc_refresh', csrf: 'cc_csrf' } as const;
const REFRESH_PATH = '/api/v1/auth';

@Injectable()
export class CookieService {
  constructor(private readonly config: ConfigService<Env, true>) {}

  private base(path = '/'): CookieOptions {
    return {
      httpOnly: true,
      secure: this.config.get('COOKIE_SECURE', { infer: true }),
      sameSite: 'lax',
      domain: this.config.get('COOKIE_DOMAIN', { infer: true }) || undefined,
      path,
    };
  }

  setSession(res: Response, access: string, refresh: string) {
    res.cookie(COOKIES.access, access, {
      ...this.base(),
      maxAge: this.config.get('ACCESS_TOKEN_TTL_MINUTES', { infer: true }) * 60_000,
    });
    res.cookie(COOKIES.refresh, refresh, {
      ...this.base(REFRESH_PATH),
      maxAge: this.config.get('REFRESH_TOKEN_TTL_DAYS', { infer: true }) * 86_400_000,
    });
  }

  clearSession(res: Response) {
    res.clearCookie(COOKIES.access, this.base());
    res.clearCookie(COOKIES.refresh, this.base(REFRESH_PATH));
  }

  setCsrf(res: Response, token: string) {
    res.cookie(COOKIES.csrf, token, this.base());
  }
}
