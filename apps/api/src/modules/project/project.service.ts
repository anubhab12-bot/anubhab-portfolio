import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Model, Types } from 'mongoose';
import type {
  PublicationStatus,
  PublicAssetSummaryDto,
  PublicProjectDto,
} from '@portfolio/shared-types';
import {
  buildPaginationMeta,
  normalizePagination,
  NotFoundDomainError,
} from '../../shared-kernel/domain-errors';
import { AssetService, toPublicAssetSummary } from '../asset/asset.service';
import { AuditLogService } from '../audit-log/audit-log.service';
import { Project, ProjectDocument } from './project.schema';

export class ProjectMetricInputDto {
  @IsString()
  @MaxLength(80)
  label!: string;

  @IsString()
  @MaxLength(80)
  value!: string;
}

export class UpsertProjectDto {
  @IsString()
  @MaxLength(140)
  title!: string;

  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: 'Slug must be lowercase kebab-case.' })
  @MaxLength(120)
  slug!: string;

  @IsString()
  @MaxLength(400)
  shortDescription!: string;

  @IsString()
  @MaxLength(8000)
  fullDescription!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  role?: string;

  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(60, { each: true })
  technologies!: string[];

  @IsOptional()
  @IsString()
  @MaxLength(300)
  liveUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  sourceCodeUrl?: string;

  @IsOptional()
  @IsMongoId()
  coverImageAssetId?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsMongoId({ each: true })
  galleryAssetIds?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(32)
  startDate?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  endDate?: string | null;

  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(300, { each: true })
  highlights!: string[];

  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => ProjectMetricInputDto)
  metrics!: ProjectMetricInputDto[];

  @IsBoolean()
  featured!: boolean;

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

function sanitizeOptionalUrl(raw?: string): string {
  const value = (raw ?? '').trim();
  if (!value) return '';
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? value : '';
  } catch {
    return '';
  }
}

@Injectable()
export class ProjectService {
  constructor(
    @InjectModel(Project.name) private readonly projectModel: Model<ProjectDocument>,
    private readonly assetService: AssetService,
    private readonly auditLog: AuditLogService,
  ) {}

  async listPublic(query?: { page?: string | number; limit?: string | number; featured?: string }) {
    const { page, limit } = normalizePagination(query?.page, query?.limit, 50);
    const filter: Record<string, unknown> = { status: 'published' };
    if (query?.featured === 'true') {
      filter.featured = true;
    }

    const [docs, total] = await Promise.all([
      this.projectModel
        .find(filter)
        .sort({ featured: -1, sortOrder: 1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.projectModel.countDocuments(filter),
    ]);

    const data = await this.mapManyToPublic(docs);
    return { data, meta: buildPaginationMeta(page, limit, total) };
  }

  async listAllPublished(): Promise<PublicProjectDto[]> {
    const docs = await this.projectModel
      .find({ status: 'published' })
      .sort({ featured: -1, sortOrder: 1, createdAt: -1 })
      .exec();
    return this.mapManyToPublic(docs);
  }

  async listPreview(): Promise<PublicProjectDto[]> {
    const docs = await this.projectModel
      .find({ status: { $ne: 'archived' } })
      .sort({ featured: -1, sortOrder: 1, createdAt: -1 })
      .exec();
    return this.mapManyToPublic(docs);
  }

  async getPublicBySlug(slug: string): Promise<PublicProjectDto> {
    const doc = await this.projectModel
      .findOne({ slug: slug.trim().toLowerCase(), status: 'published' })
      .exec();
    if (!doc) throw new NotFoundDomainError('Project');
    const [mapped] = await this.mapManyToPublic([doc]);
    return mapped;
  }

  async listAdmin(status?: string) {
    const filter: Record<string, string> = {};
    if (status === 'draft' || status === 'published' || status === 'archived') {
      filter.status = status;
    }
    const docs = await this.projectModel.find(filter).sort({ sortOrder: 1, createdAt: -1 }).exec();
    return docs.map((d) => this.toAdminDto(d));
  }

  async getStatusCounts(): Promise<Record<PublicationStatus, number>> {
    const rows = await this.projectModel.aggregate<{ _id: PublicationStatus; count: number }>([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    const counts: Record<PublicationStatus, number> = { draft: 0, published: 0, archived: 0 };
    for (const r of rows) {
      if (r._id in counts) counts[r._id] = r.count;
    }
    return counts;
  }

  async create(dto: UpsertProjectDto, actorId: string, correlationId?: string, ip?: string) {
    const doc = await this.projectModel.create({
      title: dto.title.trim(),
      slug: dto.slug.trim().toLowerCase(),
      shortDescription: dto.shortDescription.trim(),
      fullDescription: dto.fullDescription.trim(),
      role: (dto.role ?? '').trim(),
      technologies: dto.technologies.map((t) => t.trim()).filter(Boolean),
      liveUrl: sanitizeOptionalUrl(dto.liveUrl),
      sourceCodeUrl: sanitizeOptionalUrl(dto.sourceCodeUrl),
      coverImageAssetId: dto.coverImageAssetId ? new Types.ObjectId(dto.coverImageAssetId) : null,
      galleryAssetIds: (dto.galleryAssetIds ?? []).map((id) => new Types.ObjectId(id)),
      startDate: dto.startDate ? dto.startDate.trim() : null,
      endDate: dto.endDate ? dto.endDate.trim() : null,
      highlights: dto.highlights.map((h) => h.trim()).filter(Boolean),
      metrics: dto.metrics.map((m) => ({ label: m.label.trim(), value: m.value.trim() })),
      featured: Boolean(dto.featured),
      sortOrder: dto.sortOrder ?? 0,
      status: 'draft',
      publishedAt: null,
    });
    await this.auditLog.record({
      actorId,
      action: 'PROJECT_CREATED',
      entityType: 'project',
      entityId: String(doc._id),
      summary: `Created draft project (${doc.slug}).`,
      correlationId,
      ip,
    });
    return this.toAdminDto(doc);
  }

  async update(
    id: string,
    dto: UpsertProjectDto,
    actorId: string,
    correlationId?: string,
    ip?: string,
  ) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundDomainError('Project');
    const doc = await this.projectModel.findById(id).exec();
    if (!doc) throw new NotFoundDomainError('Project');

    doc.title = dto.title.trim();
    doc.slug = dto.slug.trim().toLowerCase();
    doc.shortDescription = dto.shortDescription.trim();
    doc.fullDescription = dto.fullDescription.trim();
    doc.role = (dto.role ?? '').trim();
    doc.technologies = dto.technologies.map((t) => t.trim()).filter(Boolean);
    doc.liveUrl = sanitizeOptionalUrl(dto.liveUrl);
    doc.sourceCodeUrl = sanitizeOptionalUrl(dto.sourceCodeUrl);
    doc.coverImageAssetId = dto.coverImageAssetId
      ? new Types.ObjectId(dto.coverImageAssetId)
      : null;
    doc.galleryAssetIds = (dto.galleryAssetIds ?? []).map((aid) => new Types.ObjectId(aid));
    doc.startDate = dto.startDate ? dto.startDate.trim() : null;
    doc.endDate = dto.endDate ? dto.endDate.trim() : null;
    doc.highlights = dto.highlights.map((h) => h.trim()).filter(Boolean);
    doc.metrics = dto.metrics.map((m) => ({ label: m.label.trim(), value: m.value.trim() }));
    doc.featured = Boolean(dto.featured);
    if (dto.sortOrder !== undefined) doc.sortOrder = dto.sortOrder;

    await doc.save();
    await this.auditLog.record({
      actorId,
      action: 'PROJECT_UPDATED',
      entityType: 'project',
      entityId: id,
      summary: `Updated project (${doc.slug}).`,
      correlationId,
      ip,
    });
    return this.toAdminDto(doc);
  }

  async setStatus(
    id: string,
    status: PublicationStatus,
    actorId: string,
    correlationId?: string,
    ip?: string,
  ) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundDomainError('Project');
    const doc = await this.projectModel.findById(id).exec();
    if (!doc) throw new NotFoundDomainError('Project');
    doc.status = status;
    doc.publishedAt = status === 'published' ? new Date() : null;
    await doc.save();
    await this.auditLog.record({
      actorId,
      action: `PROJECT_${status.toUpperCase()}`,
      entityType: 'project',
      entityId: id,
      summary: `Project ${doc.slug} status set to ${status}.`,
      correlationId,
      ip,
    });
    return this.toAdminDto(doc);
  }

  async reorder(ids: string[], actorId: string, correlationId?: string, ip?: string) {
    const valid = ids.filter((id) => Types.ObjectId.isValid(id));
    await Promise.all(
      valid.map((id, idx) =>
        this.projectModel.updateOne({ _id: id }, { $set: { sortOrder: idx } }).exec(),
      ),
    );
    await this.auditLog.record({
      actorId,
      action: 'PROJECT_REORDERED',
      entityType: 'project',
      summary: `Reordered ${valid.length} projects.`,
      correlationId,
      ip,
    });
    return { reordered: valid.length };
  }

  async remove(id: string, actorId: string, correlationId?: string, ip?: string) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundDomainError('Project');
    const deleted = await this.projectModel.findByIdAndDelete(id).exec();
    if (!deleted) throw new NotFoundDomainError('Project');
    await this.auditLog.record({
      actorId,
      action: 'PROJECT_DELETED',
      entityType: 'project',
      entityId: id,
      summary: `Deleted project (${deleted.slug}).`,
      correlationId,
      ip,
    });
    return { deleted: true };
  }

  private async mapManyToPublic(docs: ProjectDocument[]): Promise<PublicProjectDto[]> {
    const assetIds: Array<Types.ObjectId | null | undefined> = [];
    for (const d of docs) {
      assetIds.push(d.coverImageAssetId, ...d.galleryAssetIds);
    }
    const assetMap = await this.assetService.findByIdMap(assetIds);

    return docs.map((doc) => {
      const cover = doc.coverImageAssetId
        ? toPublicAssetSummary(assetMap.get(String(doc.coverImageAssetId)) ?? null)
        : null;
      const gallery = doc.galleryAssetIds
        .map((id) => toPublicAssetSummary(assetMap.get(String(id)) ?? null))
        .filter((a): a is PublicAssetSummaryDto => a !== null);

      return {
        id: String(doc._id),
        title: doc.title,
        slug: doc.slug,
        shortDescription: doc.shortDescription,
        fullDescription: doc.fullDescription,
        role: doc.role || null,
        technologies: doc.technologies,
        liveUrl: doc.liveUrl || null,
        sourceCodeUrl: doc.sourceCodeUrl || null,
        coverImage: cover,
        gallery,
        startDate: doc.startDate ?? null,
        endDate: doc.endDate ?? null,
        highlights: doc.highlights,
        metrics: doc.metrics.map((m) => ({ label: m.label, value: m.value })),
        featured: doc.featured,
        sortOrder: doc.sortOrder,
      };
    });
  }

  private toAdminDto(doc: ProjectDocument) {
    return {
      id: String(doc._id),
      title: doc.title,
      slug: doc.slug,
      shortDescription: doc.shortDescription,
      fullDescription: doc.fullDescription,
      role: doc.role,
      technologies: doc.technologies,
      liveUrl: doc.liveUrl,
      sourceCodeUrl: doc.sourceCodeUrl,
      coverImageAssetId: doc.coverImageAssetId ? String(doc.coverImageAssetId) : null,
      galleryAssetIds: doc.galleryAssetIds.map((id) => String(id)),
      startDate: doc.startDate ?? null,
      endDate: doc.endDate ?? null,
      highlights: doc.highlights,
      metrics: doc.metrics,
      featured: doc.featured,
      sortOrder: doc.sortOrder,
      status: doc.status,
      publishedAt: doc.publishedAt?.toISOString() ?? null,
      createdAt: doc.createdAt?.toISOString() ?? new Date().toISOString(),
      updatedAt: doc.updatedAt?.toISOString() ?? new Date().toISOString(),
    };
  }
}
