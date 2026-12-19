import { CanActivate, ExecutionContext, Inject, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { APP_CONFIG, type AppConfig } from '../../platform/config/app-config';
import { UnauthorizedDomainError } from '../../shared-kernel/domain-errors';
import { AuthService, type AuthenticatedOwnerContext } from './auth.service';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      owner?: AuthenticatedOwnerContext;
    }
  }
}

@Injectable()
export class OwnerAuthGuard implements CanActivate {
  constructor(
    private readonly authService: AuthService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const rawCookie = req.cookies?.[this.config.sessionCookieName] as string | undefined;
    const owner = await this.authService.resolveSession(rawCookie);

    if (!owner || owner.role !== 'owner') {
      throw new UnauthorizedDomainError('Owner authentication is required.');
    }

    req.owner = owner;
    return true;
  }
}
