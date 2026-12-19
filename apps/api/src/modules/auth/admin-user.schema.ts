import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type AdminUserDocument = HydratedDocument<AdminUser>;

@Schema({ collection: 'adminUsers', timestamps: true })
export class AdminUser {
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email!: string;

  @Prop({ required: true })
  passwordHash!: string;

  @Prop({ type: String, required: true, enum: ['owner'], default: 'owner' })
  role!: 'owner';

  @Prop({ default: false })
  mfaEnabled!: boolean;

  @Prop({ type: String, default: null })
  mfaSecretEnc?: string | null;

  @Prop({ default: 0 })
  failedLoginAttempts!: number;

  @Prop({ type: Date, default: null })
  lockedUntil?: Date | null;

  @Prop({ type: Date, default: null })
  lastLoginAt?: Date | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export const AdminUserSchema = SchemaFactory.createForClass(AdminUser);
