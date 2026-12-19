import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type SessionDocument = HydratedDocument<Session>;

@Schema({ collection: 'sessions', timestamps: { createdAt: true, updatedAt: false } })
export class Session {
  @Prop({ required: true, unique: true })
  tokenHash!: string;

  @Prop({ type: Types.ObjectId, ref: 'AdminUser', required: true, index: true })
  adminUserId!: Types.ObjectId;

  @Prop({ required: true })
  csrfTokenHash!: string;

  @Prop({ required: true, type: Date })
  expiresAt!: Date;

  @Prop({ type: String, default: null, maxlength: 64 })
  ipPrefix?: string | null;

  @Prop({ type: String, default: null, maxlength: 256 })
  userAgent?: string | null;

  @Prop({ type: Date, default: Date.now })
  lastSeenAt!: Date;

  createdAt!: Date;
}

export const SessionSchema = SchemaFactory.createForClass(Session);
SessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
