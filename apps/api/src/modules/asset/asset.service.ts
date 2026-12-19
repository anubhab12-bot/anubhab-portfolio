import { Inject, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomUUID } from 'crypto';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { Model, Types } from 'mongoose';
import type {
  AssetCategory,
  AssetVisibility,
  PublicAssetSummaryDto,
} from '@portfolio/shared-types';
import { APP_CONFIG, type AppConfig } from '../../platform/config/app-config';
import { DomainError, NotFoundDomainError } from '../../shared-kernel/domain-errors';
import { AuditLogService } from '../audit-log/audit-log.service';
import { Asset, AssetDocument } from './asset.schema';
import { sanitizeDisplayFileName, validateUploadedFileSignature } from './file-signature.validator';
import { STORAGE_PROVIDER, type StorageProvider } from './storage-provider.port';

export class UpdateAssetDto {
  @IsOptional()
  @IsString()
  @MaxLength(180)
  displayName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(240)
  altText?: string;

  @IsOptional()
  @IsEnum(['private', 'public'])
  visibility?: AssetVisibility;

  @IsOptional()
  @IsEnum(['avatar', 'hero', 'project', 'certificate', 'resume', 'og'])
  category?: AssetCategory;
}

export function buildPublicAssetUrl(id: string): string {
  return `/api/v1/assets/public/${id}`;
}

export function toPublicAssetSummary(asset: AssetDocument | null): PublicAssetSummaryDto | null {
  if (!asset || asset.visibility !== 'public') {
    return null;
  }
  return {
    id: String(asset._id),
    displayName: asset.displayName,
    url: buildPublicAssetUrl(String(asset._id)),
    mimeType: asset.mimeType,
    altText: asset.altText,
    width: asset.width ?? null,
    height: asset.height ?? null,
  };
}

@Injectable()
export class AssetService {
  constructor(
    @InjectModel(Asset.name) private readonly assetModel: Model<AssetDocument>,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly auditLog: AuditLogService,
  ) {}

  async upload(input: {
    file: Express.Multer.File;
    actorId: string;
    category: AssetCategory;
    visibility: AssetVisibility;
    altText?: string;
    displayName?: string;
    correlationId?: string;
    ip?: string;
  }) {
    let validated: { mimeType: string; canonicalExt: string };
    try {
      validated = validateUploadedFileSignature({
        originalName: input.file.originalname,
        declaredMimeType: input.file.mimetype,
        buffer: input.file.buffer,
        maxImageBytes: this.config.maxImageUploadBytes,
        maxResumeBytes: this.config.maxResumeUploadBytes,
      });
    } catch (err) {
      throw new DomainError('INVALID_FILE', (err as Error).message, 400);
    }

    if (input.category === 'resume' && validated.mimeType !== 'application/pdf') {
      throw new DomainError('INVALID_FILE', 'Resume uploads must be a valid PDF file.', 400);
    }

    const storageKey = `${randomUUID()}${validated.canonicalExt}`;
    const safeOriginal = sanitizeDisplayFileName(input.file.originalname);

    await this.storage.putObject(storageKey, input.file.buffer, validated.mimeType);

    const created = await this.assetModel.create({
      originalName: safeOriginal,
      displayName: sanitizeDisplayFileName(input.displayName || safeOriginal),
      storageProvider: this.config.storageProvider,
      storageKey,
      mimeType: validated.mimeType,
      sizeBytes: input.file.buffer.length,
      altText: (input.altText ?? '').trim().slice(0, 240),
      visibility: input.visibility,
      category: input.category,
      uploadedBy: new Types.ObjectId(input.actorId),
    });

    await this.auditLog.record({
      actorId: input.actorId,
      action: 'ASSET_UPLOADED',
      entityType: 'asset',
      entityId: String(created._id),
      summary: `Uploaded ${created.category} asset (${created.mimeType}, ${created.visibility}).`,
      correlationId: input.correlationId,
      ip: input.ip,
    });

    return this.toAdminDto(created);
  }

  async listAdmin(category?: string) {
    const filter: Record<string, string> = {};
    if (category) {
      filter.category = category;
    }
    const items = await this.assetModel.find(filter).sort({ createdAt: -1 }).exec();
    return items.map((doc) => this.toAdminDto(doc));
  }

  async countAll(): Promise<number> {
    return this.assetModel.countDocuments().exec();
  }

  async findByIdMap(ids: Array<string | Types.ObjectId | null | undefined>) {
    const validIds = ids
      .filter(
        (id): id is string | Types.ObjectId => Boolean(id) && Types.ObjectId.isValid(String(id)),
      )
      .map((id) => new Types.ObjectId(String(id)));
    if (validIds.length === 0) {
      return new Map<string, AssetDocument>();
    }
    const docs = await this.assetModel.find({ _id: { $in: validIds } }).exec();
    const map = new Map<string, AssetDocument>();
    for (const doc of docs) {
      map.set(String(doc._id), doc);
    }
    return map;
  }

  async getAdminFileStream(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundDomainError('Asset');
    }
    const asset = await this.assetModel.findById(id).exec();
    if (!asset) {
      throw new NotFoundDomainError('Asset');
    }
    const stream = await this.storage.getObjectStream(asset.storageKey);
    return { asset, stream };
  }

  async getPublicFileStream(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundDomainError('Asset');
    }
    const asset = await this.assetModel.findOne({ _id: id, visibility: 'public' }).exec();
    if (!asset) {
      throw new NotFoundDomainError('Asset');
    }
    const stream = await this.storage.getObjectStream(asset.storageKey);
    return { asset, stream };
  }

  async updateMetadata(
    id: string,
    dto: UpdateAssetDto,
    actorId: string,
    correlationId?: string,
    ip?: string,
  ) {
    const asset = await this.assetModel.findById(id).exec();
    if (!asset) {
      throw new NotFoundDomainError('Asset');
    }
    if (dto.displayName !== undefined) asset.displayName = sanitizeDisplayFileName(dto.displayName);
    if (dto.altText !== undefined) asset.altText = dto.altText.trim().slice(0, 240);
    if (dto.visibility !== undefined) asset.visibility = dto.visibility;
    if (dto.category !== undefined) asset.category = dto.category;
    await asset.save();

    await this.auditLog.record({
      actorId,
      action: 'ASSET_UPDATED',
      entityType: 'asset',
      entityId: String(asset._id),
      summary: `Updated asset metadata (visibility=${asset.visibility}, category=${asset.category}).`,
      correlationId,
      ip,
    });

    return this.toAdminDto(asset);
  }

  async remove(id: string, actorId: string, correlationId?: string, ip?: string) {
    const asset = await this.assetModel.findById(id).exec();
    if (!asset) {
      throw new NotFoundDomainError('Asset');
    }
    await this.storage.deleteObject(asset.storageKey);
    await this.assetModel.deleteOne({ _id: asset._id }).exec();

    await this.auditLog.record({
      actorId,
      action: 'ASSET_DELETED',
      entityType: 'asset',
      entityId: id,
      summary: `Deleted ${asset.category} asset.`,
      correlationId,
      ip,
    });

    return { deleted: true };
  }

  private toAdminDto(asset: AssetDocument) {
    const id = String(asset._id);
    return {
      id,
      originalName: asset.originalName,
      displayName: asset.displayName,
      mimeType: asset.mimeType,
      sizeBytes: asset.sizeBytes,
      altText: asset.altText,
      visibility: asset.visibility,
      category: asset.category,
      previewUrl: `/api/v1/admin/assets/${id}/download`,
      publicUrl: asset.visibility === 'public' ? buildPublicAssetUrl(id) : null,
      createdAt: asset.createdAt?.toISOString() ?? new Date().toISOString(),
      updatedAt: asset.updatedAt?.toISOString() ?? new Date().toISOString(),
    };
  }
}
