import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type AuditLogDocument = HydratedDocument<AuditLog>;

@Schema({ collection: 'auditLogs', timestamps: { createdAt: true, updatedAt: false } })
export class AuditLog {
  @Prop({ type: Types.ObjectId, ref: 'AdminUser', required: true, index: true })
  actorId!: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 80 })
  action!: string;

  @Prop({ required: true, trim: true, maxlength: 60 })
  entityType!: string;

  @Prop({ type: String, default: null, maxlength: 80 })
  entityId?: string | null;

  @Prop({ required: true, trim: true, maxlength: 500 })
  summary!: string;

  @Prop({ type: String, default: null, maxlength: 80 })
  correlationId?: string | null;

  @Prop({ type: String, default: null, maxlength: 64 })
  ipPrefix?: string | null;

  createdAt!: Date;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);
AuditLogSchema.index({ createdAt: -1 });
AuditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });
