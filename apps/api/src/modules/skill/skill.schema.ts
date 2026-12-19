import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import type { PublicationStatus } from '@portfolio/shared-types';

export type SkillDocument = HydratedDocument<Skill>;

@Schema({ collection: 'skills', timestamps: true })
export class Skill {
  @Prop({ required: true, trim: true, maxlength: 80 })
  name!: string;

  @Prop({ required: true, trim: true, maxlength: 80 })
  category!: string;

  @Prop({ type: String, default: '', trim: true, maxlength: 60 })
  proficiencyLabel!: string;

  @Prop({ type: Number, default: null, min: 0, max: 60 })
  yearsExperience?: number | null;

  @Prop({ type: String, default: '', trim: true, maxlength: 300 })
  description!: string;

  @Prop({ type: String, default: '', trim: true, maxlength: 60 })
  icon!: string;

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

export const SkillSchema = SchemaFactory.createForClass(Skill);
SkillSchema.index({ name: 1, category: 1 }, { unique: true });
SkillSchema.index({ status: 1, category: 1, sortOrder: 1 });
