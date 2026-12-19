import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import type { PublicationStatus } from '@portfolio/shared-types';

export type ProfileDocument = HydratedDocument<Profile>;

@Schema({ _id: false })
export class SocialLinkSubdoc {
  @Prop({ required: true, trim: true, maxlength: 40 })
  platform!: string;

  @Prop({ required: true, trim: true, maxlength: 80 })
  label!: string;

  @Prop({ required: true, trim: true, maxlength: 300 })
  url!: string;

  @Prop({ default: false })
  isPublic!: boolean;

  @Prop({ default: 0 })
  sortOrder!: number;
}

@Schema({ _id: false })
export class EngineeringInterestSubdoc {
  @Prop({ required: true, trim: true, maxlength: 100 })
  title!: string;

  @Prop({ default: '', trim: true, maxlength: 600 })
  description!: string;

  @Prop({ type: [String], default: [] })
  tags!: string[];

  @Prop({ default: true })
  isPublic!: boolean;
}

@Schema({ collection: 'profile', timestamps: true })
export class Profile {
  @Prop({ type: String, required: true, unique: true, default: 'primary', enum: ['primary'] })
  singletonKey!: 'primary';

  @Prop({ required: true, trim: true, maxlength: 120 })
  fullName!: string;

  @Prop({ required: true, trim: true, maxlength: 80 })
  displayName!: string;

  @Prop({ default: '', trim: true, maxlength: 180 })
  headline!: string;

  @Prop({ default: '', trim: true, maxlength: 4000 })
  professionalSummary!: string;

  @Prop({ type: String, default: '', trim: true, maxlength: 140 })
  location!: string;

  @Prop({ default: true })
  locationPublic!: boolean;

  @Prop({ type: String, default: '', trim: true, maxlength: 180 })
  email!: string;

  @Prop({ default: false })
  emailPublic!: boolean;

  @Prop({ type: String, default: '', trim: true, maxlength: 40 })
  phone!: string;

  @Prop({ default: false })
  phonePublic!: boolean;

  @Prop({ type: String, default: '', trim: true, maxlength: 140 })
  availabilityText!: string;

  @Prop({ default: false })
  availabilityPublic!: boolean;

  @Prop({ type: Types.ObjectId, ref: 'Asset', default: null })
  profilePhotoAssetId?: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'Asset', default: null })
  heroAssetId?: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'Asset', default: null })
  resumeAssetId?: Types.ObjectId | null;

  @Prop({ type: [SocialLinkSubdoc], default: [] })
  socialLinks!: SocialLinkSubdoc[];

  @Prop({ type: [EngineeringInterestSubdoc], default: [] })
  engineeringInterests!: EngineeringInterestSubdoc[];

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

export const ProfileSchema = SchemaFactory.createForClass(Profile);
