import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { APP_CONFIG, type AppConfig } from '../../platform/config/app-config';
import { ChangePasswordDto, LoginDto } from './auth.dto';
import { AuthService } from './auth.service';
import { CsrfGuard } from './csrf.guard';
import { OwnerAuthGuard } from './owner-auth.guard';

@ApiTags('admin-auth')
@Controller('api/v1/admin/auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  private setSessionCookie(res: Response, token: string, expiresAt: Date) {
    res.cookie(this.config.sessionCookieName, token, {
      httpOnly: true,
      secure: this.config.cookieSecure,
      sameSite: this.config.cookieSameSite,
      path: '/',
      expires: expiresAt,
      ...(this.config.cookieDomain ? { domain: this.config.cookieDomain } : {}),
    });
  }

  private clearSessionCookie(res: Response) {
    res.clearCookie(this.config.sessionCookieName, {
      httpOnly: true,
      secure: this.config.cookieSecure,
      sameSite: this.config.cookieSameSite,
      path: '/',
      ...(this.config.cookieDomain ? { domain: this.config.cookieDomain } : {}),
    });
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 900000 } })
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const existingToken = req.cookies?.[this.config.sessionCookieName] as string | undefined;
    const result = await this.authService.login({
      email: dto.email,
      password: dto.password,
      existingToken,
      ip: req.ip,
      userAgent: req.header('user-agent'),
      correlationId: req.correlationId,
    });

    this.setSessionCookie(res, result.rawSessionToken, result.expiresAt);
    return { data: result.session };
  }

  @Get('session')
  @UseGuards(OwnerAuthGuard)
  getSession(@Req() req: Request) {
    const owner = req.owner!;
    return {
      data: {
        id: owner.adminUserId,
        email: owner.email,
        role: owner.role,
        mfaEnabled: owner.mfaEnabled,
        lastLoginAt: owner.lastLoginAt?.toISOString() ?? null,
        csrfToken: owner.csrfToken,
      },
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(OwnerAuthGuard, CsrfGuard)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.authService.logout(req.owner!, req.ip, req.correlationId);
    this.clearSessionCookie(res);
    return { data: { loggedOut: true } };
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @UseGuards(OwnerAuthGuard, CsrfGuard)
  async changePassword(
    @Body() dto: ChangePasswordDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.changePassword({
      owner: req.owner!,
      currentPassword: dto.currentPassword,
      newPassword: dto.newPassword,
      ip: req.ip,
      userAgent: req.header('user-agent'),
      correlationId: req.correlationId,
    });

    this.setSessionCookie(res, result.rawSessionToken, result.expiresAt);
    return { data: result.session };
  }
}
