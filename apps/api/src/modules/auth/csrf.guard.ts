import { CanActivate, ExecutionContext, Inject, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { APP_CONFIG, type AppConfig } from '../../platform/config/app-config';
import { ForbiddenDomainError } from '../../shared-kernel/domain-errors';
import { safeEqualHex } from './auth.service';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    if (SAFE_METHODS.has(req.method.toUpperCase())) {
      return true;
    }

    const origin = req.header('origin');
    const referer = req.header('referer');

    // Enforce origin allowlist when browser sends Origin or Referer.
    if (origin) {
      const normalized = origin.replace(/\/+$/, '');
      if (!this.config.corsAllowedOrigins.includes(normalized)) {
        throw new ForbiddenDomainError('Cross-origin write request rejected.');
      }
    } else if (referer) {
      try {
        const refOrigin = new URL(referer).origin;
        if (!this.config.corsAllowedOrigins.includes(refOrigin)) {
          throw new ForbiddenDomainError('Cross-origin write request rejected.');
        }
      } catch {
        throw new ForbiddenDomainError('Invalid request referer.');
      }
    }

    const owner = req.owner;
    if (!owner) {
      throw new ForbiddenDomainError('CSRF validation requires an authenticated session.');
    }

    const tokenHeader = req.header('x-csrf-token');
    if (!tokenHeader || !safeEqualHex(tokenHeader, owner.csrfToken)) {
      throw new ForbiddenDomainError('Invalid or missing CSRF token.');
    }

    return true;
  }
}
