import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Injectable,
  Module,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { InjectModel, MongooseModule } from '@nestjs/mongoose';
import { ApiTags } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, MaxLength } from 'class-validator';
import type { Request } from 'express';
import { Model, Types } from 'mongoose';
import type { PublicationStatus, PublicEducationDto } from '@portfolio/shared-types';
import { NotFoundDomainError } from '../../shared-kernel/domain-errors';
import { AuditLogService } from '../audit-log/audit-log.service';
import { CsrfGuard } from '../auth/csrf.guard';
import { OwnerAuthGuard } from '../auth/owner-auth.guard';
import { ReorderIdsDto } from '../experience/experience.service';
import { Education, EducationDocument, EducationSchema } from './education.schema';

export class UpsertEducationDto {
  @IsString()
  @MaxLength(180)
  institution!: string;

  @IsString()
  @MaxLength(160)
  qualification!: string;

  @IsOptional()
  @IsString()
  @MaxLength(140)
  fieldOfStudy?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  startDate?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  endDate?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(1500)
  details?: string;

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

@Injectable()
export class EducationService {
  constructor(
    @InjectModel(Education.name) private readonly eduModel: Model<EducationDocument>,
    private readonly auditLog: AuditLogService,
  ) {}

  async listPublic(): Promise<PublicEducationDto[]> {
    const docs = await this.eduModel
      .find({ status: 'published' })
      .sort({ sortOrder: 1, startDate: -1 })
      .exec();
    return docs.map((d) => this.toPublicDto(d));
  }

  async listPreview(): Promise<PublicEducationDto[]> {
    const docs = await this.eduModel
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
    const docs = await this.eduModel.find(filter).sort({ sortOrder: 1, createdAt: -1 }).exec();
    return docs.map((d) => this.toAdminDto(d));
  }

  async getStatusCounts(): Promise<Record<PublicationStatus, number>> {
    const rows = await this.eduModel.aggregate<{ _id: PublicationStatus; count: number }>([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    const counts: Record<PublicationStatus, number> = { draft: 0, published: 0, archived: 0 };
    for (const r of rows) {
      if (r._id in counts) counts[r._id] = r.count;
    }
    return counts;
  }

  async create(dto: UpsertEducationDto, actorId: string, correlationId?: string, ip?: string) {
    const doc = await this.eduModel.create({
      institution: dto.institution.trim(),
      qualification: dto.qualification.trim(),
      fieldOfStudy: (dto.fieldOfStudy ?? '').trim(),
      startDate: dto.startDate ? dto.startDate.trim() : null,
      endDate: dto.endDate ? dto.endDate.trim() : null,
      details: (dto.details ?? '').trim(),
      sortOrder: dto.sortOrder ?? 0,
      status: 'draft',
      publishedAt: null,
    });
    await this.auditLog.record({
      actorId,
      action: 'EDUCATION_CREATED',
      entityType: 'education',
      entityId: String(doc._id),
      summary: `Created draft education (${doc.institution}).`,
      correlationId,
      ip,
    });
    return this.toAdminDto(doc);
  }

  async update(
    id: string,
    dto: UpsertEducationDto,
    actorId: string,
    correlationId?: string,
    ip?: string,
  ) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundDomainError('Education');
    const doc = await this.eduModel.findById(id).exec();
    if (!doc) throw new NotFoundDomainError('Education');
    doc.institution = dto.institution.trim();
    doc.qualification = dto.qualification.trim();
    doc.fieldOfStudy = (dto.fieldOfStudy ?? '').trim();
    doc.startDate = dto.startDate ? dto.startDate.trim() : null;
    doc.endDate = dto.endDate ? dto.endDate.trim() : null;
    doc.details = (dto.details ?? '').trim();
    if (dto.sortOrder !== undefined) doc.sortOrder = dto.sortOrder;
    await doc.save();

    await this.auditLog.record({
      actorId,
      action: 'EDUCATION_UPDATED',
      entityType: 'education',
      entityId: id,
      summary: `Updated education (${doc.institution}).`,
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
    if (!Types.ObjectId.isValid(id)) throw new NotFoundDomainError('Education');
    const doc = await this.eduModel.findById(id).exec();
    if (!doc) throw new NotFoundDomainError('Education');
    doc.status = status;
    doc.publishedAt = status === 'published' ? new Date() : null;
    await doc.save();
    await this.auditLog.record({
      actorId,
      action: `EDUCATION_${status.toUpperCase()}`,
      entityType: 'education',
      entityId: id,
      summary: `Education status set to ${status}.`,
      correlationId,
      ip,
    });
    return this.toAdminDto(doc);
  }

  async reorder(ids: string[], actorId: string, correlationId?: string, ip?: string) {
    const valid = ids.filter((id) => Types.ObjectId.isValid(id));
    await Promise.all(
      valid.map((id, idx) =>
        this.eduModel.updateOne({ _id: id }, { $set: { sortOrder: idx } }).exec(),
      ),
    );
    await this.auditLog.record({
      actorId,
      action: 'EDUCATION_REORDERED',
      entityType: 'education',
      summary: `Reordered ${valid.length} education entries.`,
      correlationId,
      ip,
    });
    return { reordered: valid.length };
  }

  async remove(id: string, actorId: string, correlationId?: string, ip?: string) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundDomainError('Education');
    const deleted = await this.eduModel.findByIdAndDelete(id).exec();
    if (!deleted) throw new NotFoundDomainError('Education');
    await this.auditLog.record({
      actorId,
      action: 'EDUCATION_DELETED',
      entityType: 'education',
      entityId: id,
      summary: `Deleted education (${deleted.institution}).`,
      correlationId,
      ip,
    });
    return { deleted: true };
  }

  private toPublicDto(doc: EducationDocument): PublicEducationDto {
    return {
      id: String(doc._id),
      institution: doc.institution,
      qualification: doc.qualification,
      fieldOfStudy: doc.fieldOfStudy || null,
      startDate: doc.startDate ?? null,
      endDate: doc.endDate ?? null,
      details: doc.details || null,
      sortOrder: doc.sortOrder,
    };
  }

  private toAdminDto(doc: EducationDocument) {
    return {
      ...this.toPublicDto(doc),
      status: doc.status,
      publishedAt: doc.publishedAt?.toISOString() ?? null,
      createdAt: doc.createdAt?.toISOString() ?? new Date().toISOString(),
      updatedAt: doc.updatedAt?.toISOString() ?? new Date().toISOString(),
    };
  }
}

@ApiTags('education')
@Controller('api/v1/education')
export class PublicEducationController {
  constructor(private readonly service: EducationService) {}

  @Get()
  @Header('Cache-Control', 'public, max-age=60, stale-while-revalidate=300')
  async list() {
    return { data: await this.service.listPublic() };
  }
}

@ApiTags('admin-education')
@Controller('api/v1/admin/education')
@UseGuards(OwnerAuthGuard, CsrfGuard)
export class AdminEducationController {
  constructor(private readonly service: EducationService) {}

  @Get()
  async list(@Query('status') status?: string) {
    return { data: await this.service.listAdmin(status) };
  }

  @Post()
  async create(@Body() dto: UpsertEducationDto, @Req() req: Request) {
    return {
      data: await this.service.create(dto, req.owner!.adminUserId, req.correlationId, req.ip),
    };
  }

  @Patch('reorder')
  async reorder(@Body() dto: ReorderIdsDto, @Req() req: Request) {
    return {
      data: await this.service.reorder(dto.ids, req.owner!.adminUserId, req.correlationId, req.ip),
    };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpsertEducationDto, @Req() req: Request) {
    return {
      data: await this.service.update(id, dto, req.owner!.adminUserId, req.correlationId, req.ip),
    };
  }

  @Patch(':id/publish')
  async publish(@Param('id') id: string, @Req() req: Request) {
    return {
      data: await this.service.setStatus(
        id,
        'published',
        req.owner!.adminUserId,
        req.correlationId,
        req.ip,
      ),
    };
  }

  @Patch(':id/unpublish')
  async unpublish(@Param('id') id: string, @Req() req: Request) {
    return {
      data: await this.service.setStatus(
        id,
        'draft',
        req.owner!.adminUserId,
        req.correlationId,
        req.ip,
      ),
    };
  }

  @Patch(':id/archive')
  async archive(@Param('id') id: string, @Req() req: Request) {
    return {
      data: await this.service.setStatus(
        id,
        'archived',
        req.owner!.adminUserId,
        req.correlationId,
        req.ip,
      ),
    };
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Req() req: Request) {
    return {
      data: await this.service.remove(id, req.owner!.adminUserId, req.correlationId, req.ip),
    };
  }
}

@Module({
  imports: [MongooseModule.forFeature([{ name: Education.name, schema: EducationSchema }])],
  controllers: [PublicEducationController, AdminEducationController],
  providers: [EducationService],
  exports: [EducationService],
})
export class EducationModule {}
