import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import type { PublicationStatus } from '@portfolio/shared-types';

export type ProjectDocument = HydratedDocument<Project>;

@Schema({ _id: false })
export class ProjectMetricSubdoc {
  @Prop({ required: true, trim: true, maxlength: 80 })
  label!: string;

  @Prop({ required: true, trim: true, maxlength: 80 })
  value!: string;
}

@Schema({ collection: 'projects', timestamps: true })
export class Project {
  @Prop({ required: true, trim: true, maxlength: 140 })
  title!: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true, maxlength: 120 })
  slug!: string;

  @Prop({ default: '', trim: true, maxlength: 400 })
  shortDescription!: string;

  @Prop({ default: '', trim: true, maxlength: 8000 })
  fullDescription!: string;

  @Prop({ type: String, default: '', trim: true, maxlength: 120 })
  role!: string;

  @Prop({ type: [String], default: [] })
  technologies!: string[];

  @Prop({ type: String, default: '', trim: true, maxlength: 300 })
  liveUrl!: string;

  @Prop({ type: String, default: '', trim: true, maxlength: 300 })
  sourceCodeUrl!: string;

  @Prop({ type: Types.ObjectId, ref: 'Asset', default: null })
  coverImageAssetId?: Types.ObjectId | null;

  @Prop({ type: [Types.ObjectId], ref: 'Asset', default: [] })
  galleryAssetIds!: Types.ObjectId[];

  @Prop({ type: String, default: null, maxlength: 32 })
  startDate?: string | null;

  @Prop({ type: String, default: null, maxlength: 32 })
  endDate?: string | null;

  @Prop({ type: [String], default: [] })
  highlights!: string[];

  @Prop({ type: [ProjectMetricSubdoc], default: [] })
  metrics!: ProjectMetricSubdoc[];

  @Prop({ default: false })
  featured!: boolean;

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

export const ProjectSchema = SchemaFactory.createForClass(Project);
ProjectSchema.index({ status: 1, featured: -1, sortOrder: 1 });
