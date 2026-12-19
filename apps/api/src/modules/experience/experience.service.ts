import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { Model, Types } from 'mongoose';
import type { PublicationStatus, PublicExperienceDto } from '@portfolio/shared-types';
import {
  buildPaginationMeta,
  normalizePagination,
  NotFoundDomainError,
} from '../../shared-kernel/domain-errors';
import { AuditLogService } from '../audit-log/audit-log.service';
import { Experience, ExperienceDocument } from './experience.schema';

export class UpsertExperienceDto {
  @IsString()
  @MaxLength(140)
  companyName!: string;

  @IsString()
  @MaxLength(140)
  jobTitle!: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  employmentType?: string;

  @IsOptional()
  @IsString()
  @MaxLength(140)
  location?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  startDate?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  endDate?: string | null;

  @IsBoolean()
  isCurrent!: boolean;

  @IsString()
  @MaxLength(2000)
  summary!: string;

  @IsArray()
  @ArrayMaxSize(25)
  @IsString({ each: true })
  @MaxLength(400, { each: true })
  responsibilities!: string[];

  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(60, { each: true })
  technologies!: string[];

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

export class ReorderIdsDto {
  @IsArray()
  @ArrayMaxSize(200)
  @IsString({ each: true })
  ids!: string[];
}

@Injectable()
export class ExperienceService {
  constructor(
    @InjectModel(Experience.name)
    private readonly expModel: Model<ExperienceDocument>,
    private readonly auditLog: AuditLogService,
  ) {}

  async listPublic(query?: { page?: string | number; limit?: string | number }) {
    const { page, limit } = normalizePagination(query?.page, query?.limit, 50);
    const filter = { status: 'published' as const };
    const [docs, total] = await Promise.all([
      this.expModel
        .find(filter)
        .sort({ sortOrder: 1, startDate: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.expModel.countDocuments(filter),
    ]);
    return {
      data: docs.map((d) => this.toPublicDto(d)),
      meta: buildPaginationMeta(page, limit, total),
    };
  }

  async listAllPublished(): Promise<PublicExperienceDto[]> {
    const docs = await this.expModel
      .find({ status: 'published' })
      .sort({ sortOrder: 1, startDate: -1 })
      .exec();
    return docs.map((d) => this.toPublicDto(d));
  }

  async listPreview(): Promise<PublicExperienceDto[]> {
    const docs = await this.expModel
      .find({ status: { $ne: 'archived' } })
      .sort({ sortOrder: 1, startDate: -1 })
      .exec();
    return docs.map((d) => this.toPublicDto(d));
  }

  async listAdmin(status?: string) {
    const filter: Record<string, string> = {};
    if (status === 'draft' || status === 'published' || status === 'archived') {
      filter.status = status;
    }
    const docs = await this.expModel.find(filter).sort({ sortOrder: 1, createdAt: -1 }).exec();
    return docs.map((d) => this.toAdminDto(d));
  }

  async getStatusCounts(): Promise<Record<PublicationStatus, number>> {
    const rows = await this.expModel.aggregate<{ _id: PublicationStatus; count: number }>([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    const counts: Record<PublicationStatus, number> = { draft: 0, published: 0, archived: 0 };
    for (const r of rows) {
      if (r._id in counts) counts[r._id] = r.count;
    }
    return counts;
  }

  async getAdminById(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundDomainError('Experience');
    const doc = await this.expModel.findById(id).exec();
    if (!doc) throw new NotFoundDomainError('Experience');
    return this.toAdminDto(doc);
  }

  async create(dto: UpsertExperienceDto, actorId: string, correlationId?: string, ip?: string) {
    const doc = await this.expModel.create({
      companyName: dto.companyName.trim(),
      jobTitle: dto.jobTitle.trim(),
      employmentType: (dto.employmentType ?? '').trim(),
      location: (dto.location ?? '').trim(),
      startDate: dto.startDate ? dto.startDate.trim() : null,
      endDate: dto.isCurrent ? null : dto.endDate ? dto.endDate.trim() : null,
      isCurrent: Boolean(dto.isCurrent),
      summary: dto.summary.trim(),
      responsibilities: dto.responsibilities.map((r) => r.trim()).filter(Boolean),
      technologies: dto.technologies.map((t) => t.trim()).filter(Boolean),
      sortOrder: dto.sortOrder ?? 0,
      status: 'draft',
      publishedAt: null,
    });
    await this.auditLog.record({
      actorId,
      action: 'EXPERIENCE_CREATED',
      entityType: 'experience',
      entityId: String(doc._id),
      summary: `Created draft experience (${doc.jobTitle || 'Untitled'}).`,
      correlationId,
      ip,
    });
    return this.toAdminDto(doc);
  }

  async update(
    id: string,
    dto: UpsertExperienceDto,
    actorId: string,
    correlationId?: string,
    ip?: string,
  ) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundDomainError('Experience');
    const doc = await this.expModel.findById(id).exec();
    if (!doc) throw new NotFoundDomainError('Experience');

    doc.companyName = dto.companyName.trim();
    doc.jobTitle = dto.jobTitle.trim();
    doc.employmentType = (dto.employmentType ?? '').trim();
    doc.location = (dto.location ?? '').trim();
    doc.startDate = dto.startDate ? dto.startDate.trim() : null;
    doc.isCurrent = Boolean(dto.isCurrent);
    doc.endDate = doc.isCurrent ? null : dto.endDate ? dto.endDate.trim() : null;
    doc.summary = dto.summary.trim();
    doc.responsibilities = dto.responsibilities.map((r) => r.trim()).filter(Boolean);
    doc.technologies = dto.technologies.map((t) => t.trim()).filter(Boolean);
    if (dto.sortOrder !== undefined) doc.sortOrder = dto.sortOrder;

    await doc.save();
    await this.auditLog.record({
      actorId,
      action: 'EXPERIENCE_UPDATED',
      entityType: 'experience',
      entityId: id,
      summary: `Updated experience (${doc.jobTitle || 'Untitled'}).`,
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
    if (!Types.ObjectId.isValid(id)) throw new NotFoundDomainError('Experience');
    const doc = await this.expModel.findById(id).exec();
    if (!doc) throw new NotFoundDomainError('Experience');
    doc.status = status;
    doc.publishedAt = status === 'published' ? new Date() : null;
    await doc.save();
    await this.auditLog.record({
      actorId,
      action: `EXPERIENCE_${status.toUpperCase()}`,
      entityType: 'experience',
      entityId: id,
      summary: `Experience status set to ${status}.`,
      correlationId,
      ip,
    });
    return this.toAdminDto(doc);
  }

  async reorder(ids: string[], actorId: string, correlationId?: string, ip?: string) {
    const valid = ids.filter((id) => Types.ObjectId.isValid(id));
    await Promise.all(
      valid.map((id, idx) =>
        this.expModel.updateOne({ _id: id }, { $set: { sortOrder: idx } }).exec(),
      ),
    );
    await this.auditLog.record({
      actorId,
      action: 'EXPERIENCE_REORDERED',
      entityType: 'experience',
      summary: `Reordered ${valid.length} experience entries.`,
      correlationId,
      ip,
    });
    return { reordered: valid.length };
  }

  async remove(id: string, actorId: string, correlationId?: string, ip?: string) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundDomainError('Experience');
    const deleted = await this.expModel.findByIdAndDelete(id).exec();
    if (!deleted) throw new NotFoundDomainError('Experience');
    await this.auditLog.record({
      actorId,
      action: 'EXPERIENCE_DELETED',
      entityType: 'experience',
      entityId: id,
      summary: `Deleted experience (${deleted.jobTitle || 'Untitled'}).`,
      correlationId,
      ip,
    });
    return { deleted: true };
  }

  private toPublicDto(doc: ExperienceDocument): PublicExperienceDto {
    return {
      id: String(doc._id),
      companyName: doc.companyName,
      jobTitle: doc.jobTitle,
      employmentType: doc.employmentType || null,
      location: doc.location || null,
      startDate: doc.startDate ?? null,
      endDate: doc.endDate ?? null,
      isCurrent: doc.isCurrent,
      summary: doc.summary,
      responsibilities: doc.responsibilities,
      technologies: doc.technologies,
      sortOrder: doc.sortOrder,
    };
  }

  private toAdminDto(doc: ExperienceDocument) {
    return {
      ...this.toPublicDto(doc),
      status: doc.status,
      publishedAt: doc.publishedAt?.toISOString() ?? null,
      createdAt: doc.createdAt?.toISOString() ?? new Date().toISOString(),
      updatedAt: doc.updatedAt?.toISOString() ?? new Date().toISOString(),
    };
  }
}
