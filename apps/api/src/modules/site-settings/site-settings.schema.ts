import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import type { AccentTheme, SectionConfigDto, SectionKey } from '@portfolio/shared-types';

export type SiteSettingsDocument = HydratedDocument<SiteSettings>;

export const DEFAULT_SECTIONS: SectionConfigDto[] = [
  { key: 'hero', label: 'Hero', visible: true, sortOrder: 0 },
  { key: 'about', label: 'About', visible: true, sortOrder: 1 },
  { key: 'skills', label: 'Skills', visible: true, sortOrder: 2 },
  { key: 'experience', label: 'Experience', visible: true, sortOrder: 3 },
  { key: 'projects', label: 'Projects', visible: true, sortOrder: 4 },
  { key: 'interests', label: 'Engineering Interests', visible: true, sortOrder: 5 },
  { key: 'education', label: 'Education', visible: true, sortOrder: 6 },
  { key: 'certifications', label: 'Certifications', visible: true, sortOrder: 7 },
  { key: 'contact', label: 'Contact', visible: true, sortOrder: 8 },
];

@Schema({ _id: false })
export class SectionConfigSubdoc {
  @Prop({
    type: String,
    required: true,
    enum: [
      'hero',
      'about',
      'skills',
      'experience',
      'projects',
      'interests',
      'education',
      'certifications',
      'contact',
    ],
  })
  key!: SectionKey;

  @Prop({ required: true, trim: true, maxlength: 60 })
  label!: string;

  @Prop({ default: true })
  visible!: boolean;

  @Prop({ default: 0 })
  sortOrder!: number;
}

@Schema({ collection: 'siteSettings', timestamps: true })
export class SiteSettings {
  @Prop({ type: String, required: true, unique: true, default: 'primary', enum: ['primary'] })
  singletonKey!: 'primary';

  @Prop({ default: 'Anubhab Nandi — Portfolio', trim: true, maxlength: 120 })
  siteTitle!: string;

  @Prop({
    default: 'Full stack developer portfolio showcasing selected work and engineering interests.',
    trim: true,
    maxlength: 300,
  })
  metaDescription!: string;

  @Prop({ type: String, default: '', trim: true, maxlength: 240 })
  canonicalBaseUrl!: string;

  @Prop({ type: Types.ObjectId, ref: 'Asset', default: null })
  ogImageAssetId?: Types.ObjectId | null;

  @Prop({ type: String, enum: ['cyan', 'blue', 'violet', 'emerald'], default: 'cyan' })
  accentTheme!: AccentTheme;

  @Prop({ type: [SectionConfigSubdoc], default: DEFAULT_SECTIONS })
  sections!: SectionConfigSubdoc[];

  @Prop({ default: '© Anubhab Nandi', trim: true, maxlength: 160 })
  footerText!: string;

  @Prop({ default: false })
  contactFormEnabled!: boolean;

  createdAt!: Date;
  updatedAt!: Date;
}

export const SiteSettingsSchema = SchemaFactory.createForClass(SiteSettings);
