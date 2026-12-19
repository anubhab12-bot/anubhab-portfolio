import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminUser, AdminUserSchema } from './admin-user.schema';
import { Session, SessionSchema } from './session.schema';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { CsrfGuard } from './csrf.guard';
import { OwnerAuthGuard } from './owner-auth.guard';
import { PasswordHasher } from './password-hasher.service';

@Global()
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AdminUser.name, schema: AdminUserSchema },
      { name: Session.name, schema: SessionSchema },
    ]),
  ],
  controllers: [AuthController],
  providers: [AuthService, PasswordHasher, OwnerAuthGuard, CsrfGuard],
  exports: [AuthService, PasswordHasher, OwnerAuthGuard, CsrfGuard],
})
export class AuthModule {}
