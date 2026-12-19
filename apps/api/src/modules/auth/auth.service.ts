import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'crypto';
import { Model, Types } from 'mongoose';
import type { AdminUserSessionDto } from '@portfolio/shared-types';
import { APP_CONFIG, type AppConfig } from '../../platform/config/app-config';
import { DomainError, UnauthorizedDomainError } from '../../shared-kernel/domain-errors';
import { AuditLogService, maskIpPrefix } from '../audit-log/audit-log.service';
import { AdminUser, AdminUserDocument } from './admin-user.schema';
import { Session, SessionDocument } from './session.schema';
import { PasswordHasher } from './password-hasher.service';

export interface AuthenticatedOwnerContext {
  adminUserId: string;
  email: string;
  role: 'owner';
  mfaEnabled: boolean;
  lastLoginAt: Date | null;
  sessionId: string;
  tokenHash: string;
  csrfToken: string;
}

export function hashOpaqueToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function deriveCsrfToken(sessionSecret: string, tokenHash: string): string {
  return createHmac('sha256', sessionSecret).update(`csrf:${tokenHash}`).digest('hex');
}

export function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
  } catch {
    return false;
  }
}

@Injectable()
export class AuthService {
  // Constant dummy Argon2id hash for timing equalization when email does not exist.
  private dummyHashPromise: Promise<string> | null = null;

  constructor(
    @InjectModel(AdminUser.name) private readonly adminModel: Model<AdminUserDocument>,
    @InjectModel(Session.name) private readonly sessionModel: Model<SessionDocument>,
    private readonly passwordHasher: PasswordHasher,
    private readonly auditLog: AuditLogService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  private getDummyHash(): Promise<string> {
    if (!this.dummyHashPromise) {
      this.dummyHashPromise = this.passwordHasher.hash(randomBytes(24).toString('hex'));
    }
    return this.dummyHashPromise;
  }

  async login(input: {
    email: string;
    password: string;
    existingToken?: string;
    ip?: string;
    userAgent?: string;
    correlationId?: string;
  }): Promise<{ rawSessionToken: string; expiresAt: Date; session: AdminUserSessionDto }> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const user = await this.adminModel.findOne({ email: normalizedEmail }).exec();

    if (!user) {
      // Equalize timing to avoid revealing whether an account exists.
      await this.passwordHasher.verify(await this.getDummyHash(), input.password);
      throw new UnauthorizedDomainError('Invalid email or password.');
    }

    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
      const remainingMinutes = Math.max(
        1,
        Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000),
      );
      throw new DomainError(
        'ACCOUNT_LOCKED',
        `Too many failed login attempts. Try again in ${remainingMinutes} minute(s).`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const validPassword = await this.passwordHasher.verify(user.passwordHash, input.password);
    if (!validPassword) {
      user.failedLoginAttempts = (user.failedLoginAttempts ?? 0) + 1;
      if (user.failedLoginAttempts >= this.config.loginMaxFailedAttempts) {
        user.lockedUntil = new Date(Date.now() + this.config.loginLockoutMinutes * 60 * 1000);
        user.failedLoginAttempts = 0;
      }
      await user.save();
      await this.auditLog.record({
        actorId: String(user._id),
        action: 'OWNER_LOGIN_FAILED',
        entityType: 'auth',
        entityId: String(user._id),
        summary: user.lockedUntil
          ? 'Failed owner sign-in attempt triggered temporary lockout.'
          : 'Failed owner sign-in attempt.',
        correlationId: input.correlationId,
        ip: input.ip,
      });
      throw new UnauthorizedDomainError('Invalid email or password.');
    }

    // Rotate away any prior session cookie presented during login.
    if (input.existingToken) {
      await this.sessionModel.deleteOne({ tokenHash: hashOpaqueToken(input.existingToken) }).exec();
    }

    user.failedLoginAttempts = 0;
    user.lockedUntil = null;
    user.lastLoginAt = new Date();
    await user.save();

    const { rawSessionToken, expiresAt, csrfToken } = await this.createSession(
      user._id,
      input.ip,
      input.userAgent,
    );

    await this.auditLog.record({
      actorId: String(user._id),
      action: 'OWNER_LOGIN_SUCCEEDED',
      entityType: 'auth',
      entityId: String(user._id),
      summary: 'Owner signed in to admin dashboard.',
      correlationId: input.correlationId,
      ip: input.ip,
    });

    return {
      rawSessionToken,
      expiresAt,
      session: {
        id: String(user._id),
        email: user.email,
        role: user.role,
        mfaEnabled: user.mfaEnabled,
        lastLoginAt: user.lastLoginAt.toISOString(),
        csrfToken,
      },
    };
  }

  private async createSession(
    adminUserId: Types.ObjectId,
    ip?: string,
    userAgent?: string,
  ): Promise<{ rawSessionToken: string; expiresAt: Date; csrfToken: string }> {
    const rawSessionToken = randomBytes(32).toString('base64url');
    const tokenHash = hashOpaqueToken(rawSessionToken);
    const csrfToken = deriveCsrfToken(this.config.sessionSecret, tokenHash);
    const csrfTokenHash = hashOpaqueToken(csrfToken);
    const expiresAt = new Date(Date.now() + this.config.sessionTtlHours * 60 * 60 * 1000);

    await this.sessionModel.create({
      tokenHash,
      adminUserId,
      csrfTokenHash,
      expiresAt,
      ipPrefix: maskIpPrefix(ip),
      userAgent: userAgent ? userAgent.slice(0, 256) : null,
      lastSeenAt: new Date(),
    });

    return { rawSessionToken, expiresAt, csrfToken };
  }

  async resolveSession(rawToken?: string): Promise<AuthenticatedOwnerContext | null> {
    if (!rawToken || rawToken.length < 20) {
      return null;
    }
    const tokenHash = hashOpaqueToken(rawToken);
    const session = await this.sessionModel.findOne({ tokenHash }).exec();
    if (!session || session.expiresAt.getTime() <= Date.now()) {
      if (session) {
        await this.sessionModel.deleteOne({ _id: session._id }).exec();
      }
      return null;
    }

    const user = await this.adminModel.findById(session.adminUserId).exec();
    if (!user || user.role !== 'owner') {
      await this.sessionModel.deleteOne({ _id: session._id }).exec();
      return null;
    }

    const csrfToken = deriveCsrfToken(this.config.sessionSecret, tokenHash);
    const expectedCsrfHash = hashOpaqueToken(csrfToken);
    if (!safeEqualHex(expectedCsrfHash, session.csrfTokenHash)) {
      return null;
    }

    // Update lastSeenAt asynchronously if older than 5 minutes to reduce writes.
    if (Date.now() - session.lastSeenAt.getTime() > 5 * 60 * 1000) {
      await this.sessionModel
        .updateOne({ _id: session._id }, { $set: { lastSeenAt: new Date() } })
        .exec();
    }

    return {
      adminUserId: String(user._id),
      email: user.email,
      role: user.role,
      mfaEnabled: user.mfaEnabled,
      lastLoginAt: user.lastLoginAt ?? null,
      sessionId: String(session._id),
      tokenHash,
      csrfToken,
    };
  }

  async logout(
    owner: AuthenticatedOwnerContext,
    ip?: string,
    correlationId?: string,
  ): Promise<void> {
    await this.sessionModel.deleteOne({ _id: new Types.ObjectId(owner.sessionId) }).exec();
    await this.auditLog.record({
      actorId: owner.adminUserId,
      action: 'OWNER_LOGOUT',
      entityType: 'auth',
      entityId: owner.adminUserId,
      summary: 'Owner signed out and session was invalidated.',
      correlationId,
      ip,
    });
  }

  async changePassword(input: {
    owner: AuthenticatedOwnerContext;
    currentPassword: string;
    newPassword: string;
    ip?: string;
    userAgent?: string;
    correlationId?: string;
  }): Promise<{ rawSessionToken: string; expiresAt: Date; session: AdminUserSessionDto }> {
    const user = await this.adminModel.findById(input.owner.adminUserId).exec();
    if (!user) {
      throw new UnauthorizedDomainError();
    }

    const valid = await this.passwordHasher.verify(user.passwordHash, input.currentPassword);
    if (!valid) {
      throw new DomainError(
        'INVALID_CURRENT_PASSWORD',
        'Current password is incorrect.',
        HttpStatus.BAD_REQUEST,
      );
    }

    if (input.currentPassword === input.newPassword) {
      throw new DomainError(
        'PASSWORD_UNCHANGED',
        'New password must be different from the current password.',
        HttpStatus.BAD_REQUEST,
      );
    }

    user.passwordHash = await this.passwordHasher.hash(input.newPassword);
    await user.save();

    // Invalidate ALL prior sessions and issue a fresh rotated session.
    await this.sessionModel.deleteMany({ adminUserId: user._id }).exec();
    const { rawSessionToken, expiresAt, csrfToken } = await this.createSession(
      user._id,
      input.ip,
      input.userAgent,
    );

    await this.auditLog.record({
      actorId: String(user._id),
      action: 'OWNER_PASSWORD_CHANGED',
      entityType: 'auth',
      entityId: String(user._id),
      summary: 'Owner password was updated and all previous sessions were revoked.',
      correlationId: input.correlationId,
      ip: input.ip,
    });

    return {
      rawSessionToken,
      expiresAt,
      session: {
        id: String(user._id),
        email: user.email,
        role: user.role,
        mfaEnabled: user.mfaEnabled,
        lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
        csrfToken,
      },
    };
  }
}
