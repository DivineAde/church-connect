import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { AuthUser } from '@churchconnect/types';
import type { Request, Response } from 'express';
import { Result } from '../../common/interceptors/response.interceptor';
import type { Env } from '../../config/env';
import {
  ChangePasswordDto,
  EmailDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
  TokenDto,
} from './auth.dto';
import { AuthService } from './auth.service';
import { CookieService, COOKIES } from './cookies';
import { createCsrfToken, isSignedCsrfToken } from './crypto';
import { Auth, type CurrentAuth, Public } from './guards';

const strict = (limit: number) => Throttle({ default: { limit, ttl: 60_000 } });

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly cookies: CookieService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Public()
  @Get('csrf')
  csrf(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const secret = this.config.get('CSRF_SECRET', { infer: true });
    // Reuse a valid token, so a second tab does not invalidate the first.
    const current = req.cookies?.[COOKIES.csrf] as string | undefined;
    const token = current && isSignedCsrfToken(current, secret) ? current : createCsrfToken(secret);
    this.cookies.setCsrf(res, token);
    res.setHeader('Cache-Control', 'no-store');
    return { token };
  }

  @Public()
  @strict(5)
  @Post('register')
  async register(@Body() dto: RegisterDto) {
    await this.auth.register(dto);
    return new Result(null, 'Check your email to finish creating your account.');
  }

  @Public()
  @strict(10)
  @HttpCode(200)
  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const tokens = await this.auth.login(dto, req.headers['user-agent']);
    this.cookies.setSession(res, tokens.access, tokens.refresh);
    return new Result(null, 'Signed in.');
  }

  @Public()
  @HttpCode(200)
  @Post('refresh')
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const tokens = await this.auth.refresh(req.cookies?.[COOKIES.refresh] as string | undefined);
    this.cookies.setSession(res, tokens.access, tokens.refresh);
    return new Result(null, 'Session renewed.');
  }

  @Public()
  @HttpCode(200)
  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(req.cookies?.[COOKIES.refresh] as string | undefined);
    this.cookies.clearSession(res);
    return new Result(null, 'Signed out.');
  }

  @Public()
  @strict(10)
  @HttpCode(200)
  @Post('verify-email')
  async verify(@Body() dto: TokenDto) {
    await this.auth.verifyEmail(dto.token);
    return new Result(null, 'Email verified. You can sign in now.');
  }

  @Public()
  @strict(3)
  @HttpCode(200)
  @Post('resend-verification')
  async resend(@Body() dto: EmailDto) {
    await this.auth.resendVerification(dto.email);
    return new Result(null, 'If that account needs verifying, a new link is on its way.');
  }

  @Public()
  @strict(3)
  @HttpCode(200)
  @Post('forgot-password')
  async forgot(@Body() dto: EmailDto) {
    await this.auth.forgotPassword(dto.email);
    return new Result(null, 'If that email has an account, a reset link is on its way.');
  }

  @Public()
  @strict(10)
  @HttpCode(200)
  @Post('reset-password')
  async reset(@Body() dto: ResetPasswordDto) {
    await this.auth.resetPassword(dto);
    return new Result(null, 'Password changed. Sign in with the new one.');
  }

  @Get('me')
  me(@Auth() auth: CurrentAuth): AuthUser {
    const { id, email, name, roles, permissions } = auth;
    return { id, email, name, roles, permissions };
  }

  @Get('sessions')
  sessions(@Auth() auth: CurrentAuth) {
    return this.auth.sessions(auth.id, auth.sessionId);
  }

  @Delete('sessions/:id')
  async revoke(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    await this.auth.revokeSession(auth.id, id);
    return new Result(null, 'Session ended.');
  }

  @HttpCode(200)
  @Post('sessions/revoke-others')
  async revokeOthers(@Auth() auth: CurrentAuth) {
    await this.auth.revokeOtherSessions(auth.id, auth.sessionId);
    return new Result(null, 'Signed out everywhere else.');
  }

  @strict(5)
  @HttpCode(200)
  @Post('change-password')
  async changePassword(@Auth() auth: CurrentAuth, @Body() dto: ChangePasswordDto) {
    await this.auth.changePassword(auth.id, auth.sessionId, dto);
    return new Result(null, 'Password changed. Other devices were signed out.');
  }
}
