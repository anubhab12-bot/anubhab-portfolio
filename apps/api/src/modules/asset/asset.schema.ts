import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import type { AssetCategory, AssetVisibility } from '@portfolio/shared-types';

export type AssetDocument = HydratedDocument<Asset>;

@Schema({ collection: 'assets', timestamps: true })
export class Asset {
  @Prop({ required: true, trim: true, maxlength: 180 })
  originalName!: string;

  @Prop({ required: true, trim: true, maxlength: 180 })
  displayName!: string;

  @Prop({ type: String, required: true, enum: ['local', 'cloudinary'], default: 'local' })
  storageProvider!: 'local' | 'cloudinary';

  @Prop({ required: true, unique: true })
  storageKey!: string;

  @Prop({ required: true, maxlength: 100 })
  mimeType!: string;

  @Prop({ required: true, min: 1 })
  sizeBytes!: number;

  @Prop({ type: Number, default: null })
  width?: number | null;

  @Prop({ type: Number, default: null })
  height?: number | null;

  @Prop({ default: '', trim: true, maxlength: 240 })
  altText!: string;

  @Prop({ type: String, required: true, enum: ['private', 'public'], default: 'private' })
  visibility!: AssetVisibility;

  @Prop({
    type: String,
    required: true,
    enum: ['avatar', 'hero', 'project', 'certificate', 'resume', 'og'],
    default: 'project',
  })
  category!: AssetCategory;

  @Prop({ type: Types.ObjectId, ref: 'AdminUser', required: true })
  uploadedBy!: Types.ObjectId;

  createdAt!: Date;
  updatedAt!: Date;
}

export const AssetSchema = SchemaFactory.createForClass(Asset);
AssetSchema.index({ visibility: 1, category: 1, createdAt: -1 });
