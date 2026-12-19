import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { Model, Types } from 'mongoose';
import type { PublicationStatus, PublicSkillDto } from '@portfolio/shared-types';
import { NotFoundDomainError } from '../../shared-kernel/domain-errors';
import { AuditLogService } from '../audit-log/audit-log.service';
import { Skill, SkillDocument } from './skill.schema';

export class UpsertSkillDto {
  @IsString()
  @MaxLength(80)
  name!: string;

  @IsString()
  @MaxLength(80)
  category!: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  proficiencyLabel?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(60)
  yearsExperience?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  icon?: string;

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

@Injectable()
export class SkillService {
  constructor(
    @InjectModel(Skill.name) private readonly skillModel: Model<SkillDocument>,
    private readonly auditLog: AuditLogService,
  ) {}

  async listPublic(category?: string): Promise<PublicSkillDto[]> {
    const filter: Record<string, string> = { status: 'published' };
    if (category) filter.category = category;
    const docs = await this.skillModel
      .find(filter)
      .sort({ category: 1, sortOrder: 1, name: 1 })
      .exec();
    return docs.map((d) => this.toPublicDto(d));
  }

  async listPreview(): Promise<PublicSkillDto[]> {
    const docs = await this.skillModel
      .find({ status: { $ne: 'archived' } })
      .sort({ category: 1, sortOrder: 1, name: 1 })
      .exec();
    return docs.map((d) => this.toPublicDto(d));
  }

  async listAdmin(status?: string) {
    const filter: Record<string, string> = {};
    if (status === 'draft' || status === 'published' || status === 'archived') {
      filter.status = status;
    }
    const docs = await this.skillModel
      .find(filter)
      .sort({ category: 1, sortOrder: 1, name: 1 })
      .exec();
    return docs.map((d) => this.toAdminDto(d));
  }

  async getStatusCounts(): Promise<Record<PublicationStatus, number>> {
    const rows = await this.skillModel.aggregate<{ _id: PublicationStatus; count: number }>([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    const counts: Record<PublicationStatus, number> = { draft: 0, published: 0, archived: 0 };
    for (const r of rows) {
      if (r._id in counts) counts[r._id] = r.count;
    }
    return counts;
  }

  async create(dto: UpsertSkillDto, actorId: string, correlationId?: string, ip?: string) {
    const doc = await this.skillModel.create({
      name: dto.name.trim(),
      category: dto.category.trim(),
      proficiencyLabel: (dto.proficiencyLabel ?? '').trim(),
      yearsExperience: dto.yearsExperience ?? null,
      description: (dto.description ?? '').trim(),
      icon: (dto.icon ?? '').trim(),
      sortOrder: dto.sortOrder ?? 0,
      status: 'draft',
      publishedAt: null,
    });
    await this.auditLog.record({
      actorId,
      action: 'SKILL_CREATED',
      entityType: 'skill',
      entityId: String(doc._id),
      summary: `Created draft skill (${doc.name}).`,
      correlationId,
      ip,
    });
    return this.toAdminDto(doc);
  }

  async update(
    id: string,
    dto: UpsertSkillDto,
    actorId: string,
    correlationId?: string,
    ip?: string,
  ) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundDomainError('Skill');
    const doc = await this.skillModel.findById(id).exec();
    if (!doc) throw new NotFoundDomainError('Skill');
    doc.name = dto.name.trim();
    doc.category = dto.category.trim();
    doc.proficiencyLabel = (dto.proficiencyLabel ?? '').trim();
    doc.yearsExperience = dto.yearsExperience ?? null;
    doc.description = (dto.description ?? '').trim();
    doc.icon = (dto.icon ?? '').trim();
    if (dto.sortOrder !== undefined) doc.sortOrder = dto.sortOrder;
    await doc.save();

    await this.auditLog.record({
      actorId,
      action: 'SKILL_UPDATED',
      entityType: 'skill',
      entityId: id,
      summary: `Updated skill (${doc.name}).`,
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
    if (!Types.ObjectId.isValid(id)) throw new NotFoundDomainError('Skill');
    const doc = await this.skillModel.findById(id).exec();
    if (!doc) throw new NotFoundDomainError('Skill');
    doc.status = status;
    doc.publishedAt = status === 'published' ? new Date() : null;
    await doc.save();

    await this.auditLog.record({
      actorId,
      action: `SKILL_${status.toUpperCase()}`,
      entityType: 'skill',
      entityId: id,
      summary: `Skill ${doc.name} status set to ${status}.`,
      correlationId,
      ip,
    });
    return this.toAdminDto(doc);
  }

  async reorder(ids: string[], actorId: string, correlationId?: string, ip?: string) {
    const valid = ids.filter((id) => Types.ObjectId.isValid(id));
    await Promise.all(
      valid.map((id, idx) =>
        this.skillModel.updateOne({ _id: id }, { $set: { sortOrder: idx } }).exec(),
      ),
    );
    await this.auditLog.record({
      actorId,
      action: 'SKILL_REORDERED',
      entityType: 'skill',
      summary: `Reordered ${valid.length} skills.`,
      correlationId,
      ip,
    });
    return { reordered: valid.length };
  }

  async remove(id: string, actorId: string, correlationId?: string, ip?: string) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundDomainError('Skill');
    const deleted = await this.skillModel.findByIdAndDelete(id).exec();
    if (!deleted) throw new NotFoundDomainError('Skill');
    await this.auditLog.record({
      actorId,
      action: 'SKILL_DELETED',
      entityType: 'skill',
      entityId: id,
      summary: `Deleted skill (${deleted.name}).`,
      correlationId,
      ip,
    });
    return { deleted: true };
  }

  private toPublicDto(doc: SkillDocument): PublicSkillDto {
    return {
      id: String(doc._id),
      name: doc.name,
      category: doc.category,
      proficiencyLabel: doc.proficiencyLabel || null,
      yearsExperience: doc.yearsExperience ?? null,
      description: doc.description || null,
      icon: doc.icon || null,
      sortOrder: doc.sortOrder,
    };
  }

  private toAdminDto(doc: SkillDocument) {
    return {
      ...this.toPublicDto(doc),
      status: doc.status,
      publishedAt: doc.publishedAt?.toISOString() ?? null,
      createdAt: doc.createdAt?.toISOString() ?? new Date().toISOString(),
      updatedAt: doc.updatedAt?.toISOString() ?? new Date().toISOString(),
    };
  }
}
