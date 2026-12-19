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
import { IsBoolean, IsInt, IsMongoId, IsOptional, IsString, MaxLength } from 'class-validator';
import type { Request } from 'express';
import { Model, Types } from 'mongoose';
import type { PublicationStatus, PublicCertificationDto } from '@portfolio/shared-types';
import { NotFoundDomainError } from '../../shared-kernel/domain-errors';
import { AssetService, toPublicAssetSummary } from '../asset/asset.service';
import { AuditLogService } from '../audit-log/audit-log.service';
import { CsrfGuard } from '../auth/csrf.guard';
import { OwnerAuthGuard } from '../auth/owner-auth.guard';
import { ReorderIdsDto } from '../experience/experience.service';
import { Certification, CertificationDocument, CertificationSchema } from './certification.schema';

export class UpsertCertificationDto {
  @IsString()
  @MaxLength(180)
  name!: string;

  @IsString()
  @MaxLength(160)
  issuer!: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  issueDate?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  expiryDate?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  credentialId?: string;

  @IsBoolean()
  credentialIdPublic!: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  credentialUrl?: string;

  @IsOptional()
  @IsMongoId()
  assetId?: string | null;

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

function sanitizeUrl(raw?: string): string {
  const val = (raw ?? '').trim();
  if (!val) return '';
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? val : '';
  } catch {
    return '';
  }
}

@Injectable()
export class CertificationService {
  constructor(
    @InjectModel(Certification.name) private readonly certModel: Model<CertificationDocument>,
    private readonly assetService: AssetService,
    private readonly auditLog: AuditLogService,
  ) {}

  async listPublic(): Promise<PublicCertificationDto[]> {
    const docs = await this.certModel
      .find({ status: 'published' })
      .sort({ sortOrder: 1, issueDate: -1 })
      .exec();
    return this.mapManyToPublic(docs);
  }

  async listPreview(): Promise<PublicCertificationDto[]> {
    const docs = await this.certModel
      .find({ status: { $ne: 'archived' } })
      .sort({ sortOrder: 1, issueDate: -1 })
      .exec();
    return this.mapManyToPublic(docs);
  }

  async listAdmin(status?: string) {
    const filter: Record<string, string> = {};
    if (status === 'draft' || status === 'published' || status === 'archived') {
      filter.status = status;
    }
    const docs = await this.certModel.find(filter).sort({ sortOrder: 1, createdAt: -1 }).exec();
    return docs.map((d) => this.toAdminDto(d));
  }

  async getStatusCounts(): Promise<Record<PublicationStatus, number>> {
    const rows = await this.certModel.aggregate<{ _id: PublicationStatus; count: number }>([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    const counts: Record<PublicationStatus, number> = { draft: 0, published: 0, archived: 0 };
    for (const r of rows) {
      if (r._id in counts) counts[r._id] = r.count;
    }
    return counts;
  }

  async create(dto: UpsertCertificationDto, actorId: string, correlationId?: string, ip?: string) {
    const doc = await this.certModel.create({
      name: dto.name.trim(),
      issuer: dto.issuer.trim(),
      issueDate: dto.issueDate ? dto.issueDate.trim() : null,
      expiryDate: dto.expiryDate ? dto.expiryDate.trim() : null,
      credentialId: (dto.credentialId ?? '').trim(),
      credentialIdPublic: Boolean(dto.credentialIdPublic),
      credentialUrl: sanitizeUrl(dto.credentialUrl),
      assetId: dto.assetId ? new Types.ObjectId(dto.assetId) : null,
      sortOrder: dto.sortOrder ?? 0,
      status: 'draft',
      publishedAt: null,
    });
    await this.auditLog.record({
      actorId,
      action: 'CERTIFICATION_CREATED',
      entityType: 'certification',
      entityId: String(doc._id),
      summary: `Created draft certification (${doc.name}).`,
      correlationId,
      ip,
    });
    return this.toAdminDto(doc);
  }

  async update(
    id: string,
    dto: UpsertCertificationDto,
    actorId: string,
    correlationId?: string,
    ip?: string,
  ) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundDomainError('Certification');
    const doc = await this.certModel.findById(id).exec();
    if (!doc) throw new NotFoundDomainError('Certification');
    doc.name = dto.name.trim();
    doc.issuer = dto.issuer.trim();
    doc.issueDate = dto.issueDate ? dto.issueDate.trim() : null;
    doc.expiryDate = dto.expiryDate ? dto.expiryDate.trim() : null;
    doc.credentialId = (dto.credentialId ?? '').trim();
    doc.credentialIdPublic = Boolean(dto.credentialIdPublic);
    doc.credentialUrl = sanitizeUrl(dto.credentialUrl);
    doc.assetId = dto.assetId ? new Types.ObjectId(dto.assetId) : null;
    if (dto.sortOrder !== undefined) doc.sortOrder = dto.sortOrder;
    await doc.save();

    await this.auditLog.record({
      actorId,
      action: 'CERTIFICATION_UPDATED',
      entityType: 'certification',
      entityId: id,
      summary: `Updated certification (${doc.name}).`,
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
    if (!Types.ObjectId.isValid(id)) throw new NotFoundDomainError('Certification');
    const doc = await this.certModel.findById(id).exec();
    if (!doc) throw new NotFoundDomainError('Certification');
    doc.status = status;
    doc.publishedAt = status === 'published' ? new Date() : null;
    await doc.save();
    await this.auditLog.record({
      actorId,
      action: `CERTIFICATION_${status.toUpperCase()}`,
      entityType: 'certification',
      entityId: id,
      summary: `Certification status set to ${status}.`,
      correlationId,
      ip,
    });
    return this.toAdminDto(doc);
  }

  async reorder(ids: string[], actorId: string, correlationId?: string, ip?: string) {
    const valid = ids.filter((id) => Types.ObjectId.isValid(id));
    await Promise.all(
      valid.map((id, idx) =>
        this.certModel.updateOne({ _id: id }, { $set: { sortOrder: idx } }).exec(),
      ),
    );
    await this.auditLog.record({
      actorId,
      action: 'CERTIFICATION_REORDERED',
      entityType: 'certification',
      summary: `Reordered ${valid.length} certifications.`,
      correlationId,
      ip,
    });
    return { reordered: valid.length };
  }

  async remove(id: string, actorId: string, correlationId?: string, ip?: string) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundDomainError('Certification');
    const deleted = await this.certModel.findByIdAndDelete(id).exec();
    if (!deleted) throw new NotFoundDomainError('Certification');
    await this.auditLog.record({
      actorId,
      action: 'CERTIFICATION_DELETED',
      entityType: 'certification',
      entityId: id,
      summary: `Deleted certification (${deleted.name}).`,
      correlationId,
      ip,
    });
    return { deleted: true };
  }

  private async mapManyToPublic(docs: CertificationDocument[]): Promise<PublicCertificationDto[]> {
    const assetMap = await this.assetService.findByIdMap(docs.map((d) => d.assetId));
    return docs.map((doc) => ({
      id: String(doc._id),
      name: doc.name,
      issuer: doc.issuer,
      issueDate: doc.issueDate ?? null,
      expiryDate: doc.expiryDate ?? null,
      credentialId: doc.credentialIdPublic && doc.credentialId ? doc.credentialId : null,
      credentialUrl: doc.credentialUrl || null,
      asset: doc.assetId ? toPublicAssetSummary(assetMap.get(String(doc.assetId)) ?? null) : null,
      sortOrder: doc.sortOrder,
    }));
  }

  private toAdminDto(doc: CertificationDocument) {
    return {
      id: String(doc._id),
      name: doc.name,
      issuer: doc.issuer,
      issueDate: doc.issueDate ?? null,
      expiryDate: doc.expiryDate ?? null,
      credentialId: doc.credentialId,
      credentialIdPublic: doc.credentialIdPublic,
      credentialUrl: doc.credentialUrl,
      assetId: doc.assetId ? String(doc.assetId) : null,
      sortOrder: doc.sortOrder,
      status: doc.status,
      publishedAt: doc.publishedAt?.toISOString() ?? null,
      createdAt: doc.createdAt?.toISOString() ?? new Date().toISOString(),
      updatedAt: doc.updatedAt?.toISOString() ?? new Date().toISOString(),
    };
  }
}

@ApiTags('certifications')
@Controller('api/v1/certifications')
export class PublicCertificationController {
  constructor(private readonly service: CertificationService) {}

  @Get()
  @Header('Cache-Control', 'public, max-age=60, stale-while-revalidate=300')
  async list() {
    return { data: await this.service.listPublic() };
  }
}

@ApiTags('admin-certifications')
@Controller('api/v1/admin/certifications')
@UseGuards(OwnerAuthGuard, CsrfGuard)
export class AdminCertificationController {
  constructor(private readonly service: CertificationService) {}

  @Get()
  async list(@Query('status') status?: string) {
    return { data: await this.service.listAdmin(status) };
  }

  @Post()
  async create(@Body() dto: UpsertCertificationDto, @Req() req: Request) {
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
  async update(@Param('id') id: string, @Body() dto: UpsertCertificationDto, @Req() req: Request) {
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
  imports: [MongooseModule.forFeature([{ name: Certification.name, schema: CertificationSchema }])],
  controllers: [PublicCertificationController, AdminCertificationController],
  providers: [CertificationService],
  exports: [CertificationService],
})
export class CertificationModule {}
