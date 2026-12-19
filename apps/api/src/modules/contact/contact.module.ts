import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Injectable,
  Module,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { InjectModel, MongooseModule, Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { IsEmail, IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import type { Request } from 'express';
import { HydratedDocument, Model, Types } from 'mongoose';
import type { ContactMessageStatus } from '@portfolio/shared-types';
import { ForbiddenDomainError, NotFoundDomainError } from '../../shared-kernel/domain-errors';
import { AuditLogService } from '../audit-log/audit-log.service';
import { CsrfGuard } from '../auth/csrf.guard';
import { OwnerAuthGuard } from '../auth/owner-auth.guard';
import { SiteSettingsService } from '../site-settings/site-settings.service';

export type ContactMessageDocument = HydratedDocument<ContactMessage>;

@Schema({ collection: 'contactMessages', timestamps: { createdAt: true, updatedAt: false } })
export class ContactMessage {
  @Prop({ required: true, trim: true, maxlength: 120 })
  senderName!: string;

  @Prop({ required: true, trim: true, lowercase: true, maxlength: 180 })
  senderEmail!: string;

  @Prop({ required: true, trim: true, maxlength: 2000 })
  message!: string;

  @Prop({ type: String, required: true, enum: ['unread', 'read', 'archived'], default: 'unread' })
  status!: ContactMessageStatus;

  createdAt!: Date;
}

export const ContactMessageSchema = SchemaFactory.createForClass(ContactMessage);
ContactMessageSchema.index({ status: 1, createdAt: -1 });

export class SubmitContactMessageDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  senderName!: string;

  @IsEmail()
  @MaxLength(180)
  senderEmail!: string;

  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  message!: string;

  // Honeypot field for basic bot spam filtering; real users leave this empty.
  @IsOptional()
  @IsString()
  @MaxLength(200)
  website?: string;
}

export class UpdateMessageStatusDto {
  @IsEnum(['unread', 'read', 'archived'])
  status!: ContactMessageStatus;
}

@Injectable()
export class ContactService {
  constructor(
    @InjectModel(ContactMessage.name) private readonly msgModel: Model<ContactMessageDocument>,
    private readonly siteSettings: SiteSettingsService,
    private readonly auditLog: AuditLogService,
  ) {}

  async submit(dto: SubmitContactMessageDto) {
    const enabled = await this.siteSettings.isContactFormEnabled();
    if (!enabled) {
      throw new ForbiddenDomainError('Contact form is currently disabled.');
    }
    // Silently accept honeypot bot submissions without persisting.
    if (dto.website && dto.website.trim().length > 0) {
      return { accepted: true };
    }
    await this.msgModel.create({
      senderName: dto.senderName.trim(),
      senderEmail: dto.senderEmail.trim().toLowerCase(),
      message: dto.message.trim(),
      status: 'unread',
    });
    return { accepted: true };
  }

  async countUnread(): Promise<number> {
    return this.msgModel.countDocuments({ status: 'unread' }).exec();
  }

  async listAdmin(status?: string) {
    const filter: Record<string, string> = {};
    if (status === 'unread' || status === 'read' || status === 'archived') {
      filter.status = status;
    }
    const docs = await this.msgModel.find(filter).sort({ createdAt: -1 }).limit(200).exec();
    return docs.map((d) => ({
      id: String(d._id),
      senderName: d.senderName,
      senderEmail: d.senderEmail,
      message: d.message,
      status: d.status,
      createdAt: d.createdAt?.toISOString() ?? new Date().toISOString(),
    }));
  }

  async updateStatus(
    id: string,
    status: ContactMessageStatus,
    actorId: string,
    correlationId?: string,
    ip?: string,
  ) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundDomainError('Contact message');
    const doc = await this.msgModel
      .findByIdAndUpdate(id, { $set: { status } }, { new: true })
      .exec();
    if (!doc) throw new NotFoundDomainError('Contact message');
    await this.auditLog.record({
      actorId,
      action: 'CONTACT_MESSAGE_STATUS_UPDATED',
      entityType: 'contactMessage',
      entityId: id,
      summary: `Marked contact message as ${status}.`,
      correlationId,
      ip,
    });
    return { id: String(doc._id), status: doc.status };
  }

  async remove(id: string, actorId: string, correlationId?: string, ip?: string) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundDomainError('Contact message');
    const deleted = await this.msgModel.findByIdAndDelete(id).exec();
    if (!deleted) throw new NotFoundDomainError('Contact message');
    await this.auditLog.record({
      actorId,
      action: 'CONTACT_MESSAGE_DELETED',
      entityType: 'contactMessage',
      entityId: id,
      summary: 'Deleted contact message.',
      correlationId,
      ip,
    });
    return { deleted: true };
  }
}

@ApiTags('contact')
@Controller('api/v1/contact-messages')
export class PublicContactController {
  constructor(private readonly service: ContactService) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 3, ttl: 900000 } })
  async submit(@Body() dto: SubmitContactMessageDto) {
    return { data: await this.service.submit(dto) };
  }
}

@ApiTags('admin-contact')
@Controller('api/v1/admin/contact-messages')
@UseGuards(OwnerAuthGuard, CsrfGuard)
export class AdminContactController {
  constructor(private readonly service: ContactService) {}

  @Get()
  async list(@Query('status') status?: string) {
    return { data: await this.service.listAdmin(status) };
  }

  @Patch(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateMessageStatusDto,
    @Req() req: Request,
  ) {
    return {
      data: await this.service.updateStatus(
        id,
        dto.status,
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
  imports: [
    MongooseModule.forFeature([{ name: ContactMessage.name, schema: ContactMessageSchema }]),
  ],
  controllers: [PublicContactController, AdminContactController],
  providers: [ContactService],
  exports: [ContactService],
})
export class ContactModule {}
