import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import type { PublicationStatus } from '@portfolio/shared-types';

export type ExperienceDocument = HydratedDocument<Experience>;

@Schema({ collection: 'experiences', timestamps: true })
export class Experience {
  @Prop({ default: '', trim: true, maxlength: 140 })
  companyName!: string;

  @Prop({ default: '', trim: true, maxlength: 140 })
  jobTitle!: string;

  @Prop({ type: String, default: '', trim: true, maxlength: 60 })
  employmentType!: string;

  @Prop({ type: String, default: '', trim: true, maxlength: 140 })
  location!: string;

  @Prop({ type: String, default: null, maxlength: 32 })
  startDate?: string | null;

  @Prop({ type: String, default: null, maxlength: 32 })
  endDate?: string | null;

  @Prop({ default: false })
  isCurrent!: boolean;

  @Prop({ default: '', trim: true, maxlength: 2000 })
  summary!: string;

  @Prop({ type: [String], default: [] })
  responsibilities!: string[];

  @Prop({ type: [String], default: [] })
  technologies!: string[];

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

export const ExperienceSchema = SchemaFactory.createForClass(Experience);
ExperienceSchema.index({ status: 1, sortOrder: 1, startDate: -1 });
