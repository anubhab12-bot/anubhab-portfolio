import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import type { PublicationStatus } from '@portfolio/shared-types';

export type CertificationDocument = HydratedDocument<Certification>;

@Schema({ collection: 'certifications', timestamps: true })
export class Certification {
  @Prop({ required: true, trim: true, maxlength: 180 })
  name!: string;

  @Prop({ required: true, trim: true, maxlength: 160 })
  issuer!: string;

  @Prop({ type: String, default: null, maxlength: 32 })
  issueDate?: string | null;

  @Prop({ type: String, default: null, maxlength: 32 })
  expiryDate?: string | null;

  @Prop({ type: String, default: '', trim: true, maxlength: 120 })
  credentialId!: string;

  @Prop({ default: false })
  credentialIdPublic!: boolean;

  @Prop({ type: String, default: '', trim: true, maxlength: 300 })
  credentialUrl!: string;

  @Prop({ type: Types.ObjectId, ref: 'Asset', default: null })
  assetId?: Types.ObjectId | null;

  @Prop({ default: 0 })
  sortOrder!: number;

  @Prop({
    type: String,
    required: true,
    enum: ['draft', 'published', 'archived'],
    default: 'draft',
  })
  status!: PublicationStatus;

  @Prop({ type: Date, default: null })
  publishedAt?: Date | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export const CertificationSchema = SchemaFactory.createForClass(Certification);
CertificationSchema.index({ status: 1, sortOrder: 1, issueDate: -1 });
