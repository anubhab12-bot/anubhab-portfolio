import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import type { PublicationStatus } from '@portfolio/shared-types';

export type EducationDocument = HydratedDocument<Education>;

@Schema({ collection: 'education', timestamps: true })
export class Education {
  @Prop({ required: true, trim: true, maxlength: 180 })
  institution!: string;

  @Prop({ required: true, trim: true, maxlength: 160 })
  qualification!: string;

  @Prop({ type: String, default: '', trim: true, maxlength: 140 })
  fieldOfStudy!: string;

  @Prop({ type: String, default: null, maxlength: 32 })
  startDate?: string | null;

  @Prop({ type: String, default: null, maxlength: 32 })
  endDate?: string | null;

  @Prop({ type: String, default: '', trim: true, maxlength: 1500 })
  details!: string;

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

export const EducationSchema = SchemaFactory.createForClass(Education);
EducationSchema.index({ status: 1, sortOrder: 1, startDate: -1 });
