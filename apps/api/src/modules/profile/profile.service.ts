import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type { PublicProfileDto } from '@portfolio/shared-types';
import { NotFoundDomainError } from '../../shared-kernel/domain-errors';
import { AssetService, toPublicAssetSummary } from '../asset/asset.service';
import { AuditLogService } from '../audit-log/audit-log.service';
import { UpdateProfileDto } from './profile.dto';
import { Profile, ProfileDocument } from './profile.schema';

function isSafeHttpUrl(url: string): boolean {
  if (url.startsWith('mailto:') || url.startsWith('tel:')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

@Injectable()
export class ProfileService {
  constructor(
    @InjectModel(Profile.name) private readonly profileModel: Model<ProfileDocument>,
    private readonly assetService: AssetService,
    private readonly auditLog: AuditLogService,
  ) {}

  async getPublic(): Promise<PublicProfileDto | null> {
    const doc = await this.profileModel
      .findOne({ singletonKey: 'primary', status: 'published' })
      .exec();
    if (!doc) return null;
    return this.toPublicDto(doc);
  }

  async getPreview(): Promise<PublicProfileDto | null> {
    const doc = await this.profileModel.findOne({ singletonKey: 'primary' }).exec();
    if (!doc) return null;
    return this.toPublicDto(doc);
  }

  async getPublicResumeAssetId(): Promise<string | null> {
    const doc = await this.profileModel
      .findOne({ singletonKey: 'primary', status: 'published' })
      .select('resumeAssetId')
      .lean();
    return doc?.resumeAssetId ? String(doc.resumeAssetId) : null;
  }

  async getAdmin() {
    const doc = await this.profileModel.findOne({ singletonKey: 'primary' }).exec();
    return doc ? this.toAdminDto(doc) : null;
  }

  async getStatus(): Promise<'draft' | 'published' | 'archived' | 'empty'> {
    const doc = await this.profileModel
      .findOne({ singletonKey: 'primary' })
      .select('status')
      .lean();
    return doc?.status ?? 'empty';
  }

  async upsert(dto: UpdateProfileDto, actorId: string, correlationId?: string, ip?: string) {
    const sanitizedLinks = dto.socialLinks
      .filter((link) => isSafeHttpUrl(link.url.trim()))
      .map((link) => ({
        platform: link.platform.trim(),
        label: link.label.trim(),
        url: link.url.trim(),
        isPublic: Boolean(link.isPublic),
        sortOrder: link.sortOrder,
      }));

    const existing = await this.profileModel.findOne({ singletonKey: 'primary' }).exec();
    const payload = {
      singletonKey: 'primary' as const,
      fullName: dto.fullName.trim(),
      displayName: dto.displayName.trim(),
      headline: dto.headline.trim(),
      professionalSummary: dto.professionalSummary.trim(),
      location: (dto.location ?? '').trim(),
      locationPublic: Boolean(dto.locationPublic),
      email: (dto.email ?? '').trim(),
      emailPublic: Boolean(dto.emailPublic),
      phone: (dto.phone ?? '').trim(),
      phonePublic: Boolean(dto.phonePublic),
      availabilityText: (dto.availabilityText ?? '').trim(),
      availabilityPublic: Boolean(dto.availabilityPublic),
      profilePhotoAssetId: dto.profilePhotoAssetId
        ? new Types.ObjectId(dto.profilePhotoAssetId)
        : null,
      heroAssetId: dto.heroAssetId ? new Types.ObjectId(dto.heroAssetId) : null,
      resumeAssetId: dto.resumeAssetId ? new Types.ObjectId(dto.resumeAssetId) : null,
      socialLinks: sanitizedLinks,
      engineeringInterests: dto.engineeringInterests.map((item) => ({
        title: item.title.trim(),
        description: item.description.trim(),
        tags: item.tags.map((t) => t.trim()).filter(Boolean),
        isPublic: Boolean(item.isPublic),
      })),
    };

    const doc = existing
      ? Object.assign(existing, payload)
      : new this.profileModel({ ...payload, status: 'draft', publishedAt: null });

    await doc.save();

    await this.auditLog.record({
      actorId,
      action: 'PROFILE_UPDATED',
      entityType: 'profile',
      entityId: String(doc._id),
      summary: `Updated profile fields (status=${doc.status}).`,
      correlationId,
      ip,
    });

    return this.toAdminDto(doc);
  }

  async setPublication(
    status: 'published' | 'draft',
    actorId: string,
    correlationId?: string,
    ip?: string,
  ) {
    const doc = await this.profileModel.findOne({ singletonKey: 'primary' }).exec();
    if (!doc) {
      throw new NotFoundDomainError('Profile');
    }
    doc.status = status;
    doc.publishedAt = status === 'published' ? new Date() : null;
    await doc.save();

    await this.auditLog.record({
      actorId,
      action: status === 'published' ? 'PROFILE_PUBLISHED' : 'PROFILE_UNPUBLISHED',
      entityType: 'profile',
      entityId: String(doc._id),
      summary: `Profile status changed to ${status}.`,
      correlationId,
      ip,
    });

    return this.toAdminDto(doc);
  }

  private async toPublicDto(doc: ProfileDocument): Promise<PublicProfileDto> {
    const assetMap = await this.assetService.findByIdMap([
      doc.profilePhotoAssetId,
      doc.heroAssetId,
      doc.resumeAssetId,
    ]);
    const photo = doc.profilePhotoAssetId
      ? toPublicAssetSummary(assetMap.get(String(doc.profilePhotoAssetId)) ?? null)
      : null;
    const hero = doc.heroAssetId
      ? toPublicAssetSummary(assetMap.get(String(doc.heroAssetId)) ?? null)
      : null;
    const resume = doc.resumeAssetId
      ? toPublicAssetSummary(assetMap.get(String(doc.resumeAssetId)) ?? null)
      : null;

    return {
      fullName: doc.fullName,
      displayName: doc.displayName,
      headline: doc.headline,
      professionalSummary: doc.professionalSummary,
      location: doc.locationPublic && doc.location ? doc.location : null,
      email: doc.emailPublic && doc.email ? doc.email : null,
      phone: doc.phonePublic && doc.phone ? doc.phone : null,
      availabilityText:
        doc.availabilityPublic && doc.availabilityText ? doc.availabilityText : null,
      profilePhoto: photo,
      heroImage: hero,
      hasResume: Boolean(resume),
      resumeUrl: resume ? '/api/v1/resume' : null,
      socialLinks: doc.socialLinks
        .filter((link) => link.isPublic && isSafeHttpUrl(link.url))
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((link) => ({
          platform: link.platform,
          label: link.label,
          url: link.url,
          sortOrder: link.sortOrder,
        })),
      engineeringInterests: doc.engineeringInterests
        .filter((item) => item.isPublic)
        .map((item) => ({
          title: item.title,
          description: item.description,
          tags: item.tags,
        })),
    };
  }

  private toAdminDto(doc: ProfileDocument) {
    return {
      id: String(doc._id),
      fullName: doc.fullName,
      displayName: doc.displayName,
      headline: doc.headline,
      professionalSummary: doc.professionalSummary,
      location: doc.location,
      locationPublic: doc.locationPublic,
      email: doc.email,
      emailPublic: doc.emailPublic,
      phone: doc.phone,
      phonePublic: doc.phonePublic,
      availabilityText: doc.availabilityText,
      availabilityPublic: doc.availabilityPublic,
      profilePhotoAssetId: doc.profilePhotoAssetId ? String(doc.profilePhotoAssetId) : null,
      heroAssetId: doc.heroAssetId ? String(doc.heroAssetId) : null,
      resumeAssetId: doc.resumeAssetId ? String(doc.resumeAssetId) : null,
      socialLinks: doc.socialLinks,
      engineeringInterests: doc.engineeringInterests,
      status: doc.status,
      publishedAt: doc.publishedAt?.toISOString() ?? null,
      updatedAt: doc.updatedAt?.toISOString() ?? new Date().toISOString(),
    };
  }
}
