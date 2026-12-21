import type {
  AdminAnalyticsSummaryDto,
  AdminFeedbackDto,
  AnalyticsEventType,
  PublicFeedbackDto,
  VisitorSessionDto,
} from '@portfolio/shared-types';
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
  Req,
  UseGuards,
} from '@nestjs/common';
import { InjectModel, MongooseModule, Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import type { Request } from 'express';
import { HydratedDocument, Model, Types } from 'mongoose';
import { NotFoundDomainError } from '../../shared-kernel/domain-errors';
import { AuditLogService } from '../audit-log/audit-log.service';
import { CsrfGuard } from '../auth/csrf.guard';
import { OwnerAuthGuard } from '../auth/owner-auth.guard';

export type VisitorSessionDocument = HydratedDocument<VisitorSession>;
export type AnalyticsEventDocument = HydratedDocument<AnalyticsEvent>;
export type VisitorFeedbackDocument = HydratedDocument<VisitorFeedback>;

@Schema({ collection: 'visitorSessions', timestamps: true })
export class VisitorSession {
  @Prop({ required: true, unique: true, trim: true, maxlength: 100 })
  sessionId!: string;

  @Prop({ type: String, trim: true, maxlength: 80, default: null })
  visitorName?: string | null;

  @Prop({ type: String, trim: true, maxlength: 80, default: null })
  visitorRole?: string | null;

  @Prop({ type: String, trim: true, maxlength: 120, default: null })
  visitorCompany?: string | null;

  @Prop({ type: String, trim: true, maxlength: 240, default: null })
  visitPurpose?: string | null;

  @Prop({ type: Number, default: 0 })
  visitCount!: number;

  @Prop({ type: Number, default: 0 })
  cvDownloadCount!: number;

  @Prop({ type: Number, default: 0 })
  shareCount!: number;

  @Prop({ type: Number, default: 0 })
  projectClickCount!: number;

  @Prop({ type: String, trim: true, maxlength: 160, default: null })
  userAgentSummary?: string | null;

  @Prop({ type: Date, default: () => new Date() })
  firstSeenAt!: Date;

  @Prop({ type: Date, default: () => new Date() })
  lastSeenAt!: Date;
}

export const VisitorSessionSchema = SchemaFactory.createForClass(VisitorSession);
VisitorSessionSchema.index({ lastSeenAt: -1 });

@Schema({ collection: 'analyticsEvents', timestamps: { createdAt: true, updatedAt: false } })
export class AnalyticsEvent {
  @Prop({ required: true, trim: true, maxlength: 100 })
  sessionId!: string;

  @Prop({
    type: String,
    required: true,
    enum: ['page_view', 'cv_download', 'profile_share', 'project_click'],
  })
  eventType!: AnalyticsEventType;

  @Prop({ type: String, trim: true, maxlength: 120, default: null })
  projectSlug?: string | null;

  @Prop({ type: String, trim: true, maxlength: 160, default: null })
  projectTitle?: string | null;

  @Prop({ type: String, trim: true, maxlength: 60, default: null })
  shareMethod?: string | null;

  createdAt!: Date;
}

export const AnalyticsEventSchema = SchemaFactory.createForClass(AnalyticsEvent);
AnalyticsEventSchema.index({ createdAt: -1 });
AnalyticsEventSchema.index({ eventType: 1, createdAt: -1 });

@Schema({ collection: 'visitorFeedbacks', timestamps: { createdAt: true, updatedAt: false } })
export class VisitorFeedback {
  @Prop({ type: String, trim: true, maxlength: 100, default: null })
  sessionId?: string | null;

  @Prop({ required: true, trim: true, maxlength: 80 })
  visitorName!: string;

  @Prop({ type: String, trim: true, maxlength: 80, default: null })
  visitorRole?: string | null;

  @Prop({ type: Number, required: true, min: 1, max: 5 })
  rating!: number;

  @Prop({ required: true, trim: true, maxlength: 1000 })
  comment!: string;

  @Prop({ type: Boolean, default: true })
  isVisible!: boolean;

  createdAt!: Date;
}

export const VisitorFeedbackSchema = SchemaFactory.createForClass(VisitorFeedback);
VisitorFeedbackSchema.index({ isVisible: 1, createdAt: -1 });

export class UpsertVisitorSessionDto {
  @IsString()
  @MinLength(8)
  @MaxLength(100)
  sessionId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  visitorName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  visitorRole?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  visitorCompany?: string;

  @IsOptional()
  @IsString()
  @MaxLength(240)
  visitPurpose?: string;

  @IsOptional()
  @IsBoolean()
  isVisit?: boolean;
}

export class TrackAnalyticsEventDto {
  @IsString()
  @MinLength(8)
  @MaxLength(100)
  sessionId!: string;

  @IsEnum(['page_view', 'cv_download', 'profile_share', 'project_click'])
  eventType!: AnalyticsEventType;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  projectSlug?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  projectTitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  shareMethod?: string;
}

export class SubmitFeedbackDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  sessionId?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  visitorName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  visitorRole?: string;

  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @IsString()
  @MinLength(4)
  @MaxLength(1000)
  comment!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  website?: string;
}

export class ToggleFeedbackVisibilityDto {
  @IsBoolean()
  isVisible!: boolean;
}

function summarizeUserAgent(ua?: string): string | null {
  if (!ua) return null;
  const isMobile = /Mobile|Android|iPhone|iPad/i.test(ua);
  const browser = /Edg\//i.test(ua)
    ? 'Edge'
    : /Chrome\//i.test(ua)
      ? 'Chrome'
      : /Firefox\//i.test(ua)
        ? 'Firefox'
        : /Safari\//i.test(ua)
          ? 'Safari'
          : 'Browser';
  const os = /Windows/i.test(ua)
    ? 'Windows'
    : /Android/i.test(ua)
      ? 'Android'
      : /iPhone|iPad/i.test(ua)
        ? 'iOS'
        : /Mac OS/i.test(ua)
          ? 'macOS'
          : /Linux/i.test(ua)
            ? 'Linux'
            : 'Other';
  return `${isMobile ? 'Mobile' : 'Desktop'} · ${browser} · ${os}`;
}

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectModel(VisitorSession.name)
    private readonly sessionModel: Model<VisitorSessionDocument>,
    @InjectModel(AnalyticsEvent.name)
    private readonly eventModel: Model<AnalyticsEventDocument>,
    @InjectModel(VisitorFeedback.name)
    private readonly feedbackModel: Model<VisitorFeedbackDocument>,
    private readonly auditLog: AuditLogService,
  ) {}

  async upsertSession(dto: UpsertVisitorSessionDto, userAgent?: string): Promise<VisitorSessionDto> {
    const now = new Date();
    const setFields: Record<string, unknown> = {
      lastSeenAt: now,
    };
    if (dto.visitorName !== undefined && dto.visitorName.trim()) {
      setFields.visitorName = dto.visitorName.trim();
    }
    if (dto.visitorRole !== undefined && dto.visitorRole.trim()) {
      setFields.visitorRole = dto.visitorRole.trim();
    }
    if (dto.visitorCompany !== undefined && dto.visitorCompany.trim()) {
      setFields.visitorCompany = dto.visitorCompany.trim();
    }
    if (dto.visitPurpose !== undefined && dto.visitPurpose.trim()) {
      setFields.visitPurpose = dto.visitPurpose.trim();
    }
    const uaSummary = summarizeUserAgent(userAgent);
    if (uaSummary) {
      setFields.userAgentSummary = uaSummary;
    }

    const update: Record<string, unknown> = {
      $set: setFields,
      $setOnInsert: {
        sessionId: dto.sessionId.trim(),
        firstSeenAt: now,
      },
    };
    if (dto.isVisit) {
      update.$inc = { visitCount: 1 };
    }

    const doc = await this.sessionModel
      .findOneAndUpdate({ sessionId: dto.sessionId.trim() }, update, {
        new: true,
        upsert: true,
      })
      .exec();

    return {
      sessionId: doc.sessionId,
      visitorName: doc.visitorName ?? null,
      visitorRole: doc.visitorRole ?? null,
      visitorCompany: doc.visitorCompany ?? null,
      visitPurpose: doc.visitPurpose ?? null,
      visitCount: doc.visitCount,
      cvDownloadCount: doc.cvDownloadCount,
      shareCount: doc.shareCount,
      projectClickCount: doc.projectClickCount,
      userAgentSummary: doc.userAgentSummary ?? null,
      firstSeenAt: doc.firstSeenAt.toISOString(),
      lastSeenAt: doc.lastSeenAt.toISOString(),
    };
  }

  async trackEvent(dto: TrackAnalyticsEventDto, userAgent?: string): Promise<{ recorded: boolean }> {
    const now = new Date();
    const sessionId = dto.sessionId.trim();

    const inc: Record<string, number> = {};
    if (dto.eventType === 'page_view') inc.visitCount = 1;
    if (dto.eventType === 'cv_download') inc.cvDownloadCount = 1;
    if (dto.eventType === 'profile_share') inc.shareCount = 1;
    if (dto.eventType === 'project_click') inc.projectClickCount = 1;

    await this.sessionModel
      .findOneAndUpdate(
        { sessionId },
        {
          $set: {
            lastSeenAt: now,
            ...(summarizeUserAgent(userAgent) ? { userAgentSummary: summarizeUserAgent(userAgent) } : {}),
          },
          $setOnInsert: {
            sessionId,
            firstSeenAt: now,
          },
          $inc: inc,
        },
        { upsert: true },
      )
      .exec();

    await this.eventModel.create({
      sessionId,
      eventType: dto.eventType,
      projectSlug: dto.projectSlug?.trim() || null,
      projectTitle: dto.projectTitle?.trim() || null,
      shareMethod: dto.shareMethod?.trim() || null,
    });

    return { recorded: true };
  }

  async listPublicFeedback(): Promise<PublicFeedbackDto[]> {
    const docs = await this.feedbackModel
      .find({ isVisible: true })
      .sort({ createdAt: -1 })
      .limit(24)
      .lean()
      .exec();
    return docs.map((d) => ({
      id: d._id.toString(),
      visitorName: d.visitorName,
      visitorRole: d.visitorRole ?? null,
      rating: d.rating,
      comment: d.comment,
      createdAt: d.createdAt.toISOString(),
    }));
  }

  async submitFeedback(dto: SubmitFeedbackDto): Promise<PublicFeedbackDto> {
    if (dto.website && dto.website.trim().length > 0) {
      return {
        id: 'accepted',
        visitorName: dto.visitorName.trim(),
        visitorRole: dto.visitorRole?.trim() || null,
        rating: dto.rating,
        comment: dto.comment.trim(),
        createdAt: new Date().toISOString(),
      };
    }

    const doc = await this.feedbackModel.create({
      sessionId: dto.sessionId?.trim() || null,
      visitorName: dto.visitorName.trim(),
      visitorRole: dto.visitorRole?.trim() || null,
      rating: dto.rating,
      comment: dto.comment.trim(),
      isVisible: true,
    });

    if (dto.sessionId?.trim()) {
      await this.sessionModel
        .updateOne(
          { sessionId: dto.sessionId.trim() },
          {
            $set: {
              visitorName: dto.visitorName.trim(),
              ...(dto.visitorRole?.trim() ? { visitorRole: dto.visitorRole.trim() } : {}),
              lastSeenAt: new Date(),
            },
          },
        )
        .exec();
    }

    return {
      id: doc._id.toString(),
      visitorName: doc.visitorName,
      visitorRole: doc.visitorRole ?? null,
      rating: doc.rating,
      comment: doc.comment,
      createdAt: doc.createdAt.toISOString(),
    };
  }

  async getAdminAnalyticsSummary(): Promise<AdminAnalyticsSummaryDto> {
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setUTCDate(fourteenDaysAgo.getUTCDate() - 13);
    fourteenDaysAgo.setUTCHours(0, 0, 0, 0);

    const [
      uniqueVisitors,
      eventTotalsAgg,
      dailyAgg,
      projectAgg,
      visitorsDocs,
      recentEventsDocs,
      feedbackCount,
    ] = await Promise.all([
      this.sessionModel.countDocuments().exec(),
      this.eventModel
        .aggregate<{ _id: AnalyticsEventType; count: number }>([
          { $group: { _id: '$eventType', count: { $sum: 1 } } },
        ])
        .exec(),
      this.eventModel
        .aggregate<{
          _id: { date: string; eventType: AnalyticsEventType };
          count: number;
        }>([
          { $match: { createdAt: { $gte: fourteenDaysAgo } } },
          {
            $group: {
              _id: {
                date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                eventType: '$eventType',
              },
              count: { $sum: 1 },
            },
          },
        ])
        .exec(),
      this.eventModel
        .aggregate<{ _id: { slug: string; title: string }; count: number }>([
          { $match: { eventType: 'project_click', projectSlug: { $ne: null } } },
          {
            $group: {
              _id: {
                slug: '$projectSlug',
                title: { $ifNull: ['$projectTitle', '$projectSlug'] },
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { count: -1 } },
          { $limit: 10 },
        ])
        .exec(),
      this.sessionModel.find().sort({ lastSeenAt: -1 }).limit(50).lean().exec(),
      this.eventModel.find().sort({ createdAt: -1 }).limit(40).lean().exec(),
      this.feedbackModel.countDocuments().exec(),
    ]);

    const totalsMap: Record<AnalyticsEventType, number> = {
      page_view: 0,
      cv_download: 0,
      profile_share: 0,
      project_click: 0,
    };
    for (const row of eventTotalsAgg) {
      totalsMap[row._id] = row.count;
    }

    const dailyMap = new Map<
      string,
      { views: number; cvDownloads: number; shares: number; projectClicks: number }
    >();
    for (let i = 0; i < 14; i++) {
      const d = new Date(fourteenDaysAgo);
      d.setUTCDate(fourteenDaysAgo.getUTCDate() + i);
      const key = d.toISOString().slice(0, 10);
      dailyMap.set(key, { views: 0, cvDownloads: 0, shares: 0, projectClicks: 0 });
    }
    for (const row of dailyAgg) {
      const bucket = dailyMap.get(row._id.date);
      if (!bucket) continue;
      if (row._id.eventType === 'page_view') bucket.views += row.count;
      if (row._id.eventType === 'cv_download') bucket.cvDownloads += row.count;
      if (row._id.eventType === 'profile_share') bucket.shares += row.count;
      if (row._id.eventType === 'project_click') bucket.projectClicks += row.count;
    }

    const roleCounts = new Map<string, number>();
    const sessionLookup = new Map<
      string,
      { visitorName?: string | null; visitorRole?: string | null }
    >();
    for (const v of visitorsDocs) {
      sessionLookup.set(v.sessionId, {
        visitorName: v.visitorName ?? null,
        visitorRole: v.visitorRole ?? null,
      });
      const role = v.visitorRole?.trim() || 'Anonymous';
      roleCounts.set(role, (roleCounts.get(role) ?? 0) + 1);
    }

    return {
      totals: {
        uniqueVisitors,
        totalViews: totalsMap.page_view,
        cvDownloads: totalsMap.cv_download,
        profileShares: totalsMap.profile_share,
        projectClicks: totalsMap.project_click,
        feedbackCount,
      },
      dailySeries: Array.from(dailyMap.entries()).map(([date, counts]) => ({
        date,
        ...counts,
      })),
      projectBreakdown: projectAgg.map((p) => ({
        projectSlug: p._id.slug,
        projectTitle: p._id.title,
        clicks: p.count,
      })),
      roleBreakdown: Array.from(roleCounts.entries())
        .map(([role, count]) => ({ role, count }))
        .sort((a, b) => b.count - a.count),
      visitors: visitorsDocs.map((v) => ({
        sessionId: v.sessionId,
        visitorName: v.visitorName ?? null,
        visitorRole: v.visitorRole ?? null,
        visitorCompany: v.visitorCompany ?? null,
        visitPurpose: v.visitPurpose ?? null,
        visitCount: v.visitCount,
        cvDownloadCount: v.cvDownloadCount,
        shareCount: v.shareCount,
        projectClickCount: v.projectClickCount,
        userAgentSummary: v.userAgentSummary ?? null,
        firstSeenAt: v.firstSeenAt.toISOString(),
        lastSeenAt: v.lastSeenAt.toISOString(),
      })),
      recentEvents: recentEventsDocs.map((e) => {
        const who = sessionLookup.get(e.sessionId);
        return {
          id: e._id.toString(),
          sessionId: e.sessionId,
          visitorName: who?.visitorName ?? null,
          visitorRole: who?.visitorRole ?? null,
          eventType: e.eventType,
          projectSlug: e.projectSlug ?? null,
          projectTitle: e.projectTitle ?? null,
          shareMethod: e.shareMethod ?? null,
          createdAt: e.createdAt.toISOString(),
        };
      }),
    };
  }

  async listAdminFeedback(): Promise<AdminFeedbackDto[]> {
    const docs = await this.feedbackModel.find().sort({ createdAt: -1 }).limit(100).lean().exec();
    return docs.map((d) => ({
      id: d._id.toString(),
      sessionId: d.sessionId ?? null,
      visitorName: d.visitorName,
      visitorRole: d.visitorRole ?? null,
      rating: d.rating,
      comment: d.comment,
      isVisible: d.isVisible,
      createdAt: d.createdAt.toISOString(),
    }));
  }

  async toggleFeedbackVisibility(id: string, isVisible: boolean, actorId: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundDomainError('Feedback item not found.');
    }
    const updated = await this.feedbackModel
      .findByIdAndUpdate(id, { isVisible }, { new: true })
      .exec();
    if (!updated) throw new NotFoundDomainError('Feedback item not found.');

    await this.auditLog.record({
      actorId,
      action: isVisible ? 'feedback.show' : 'feedback.hide',
      entityType: 'feedback',
      entityId: id,
      summary: `${isVisible ? 'Showed' : 'Hidden'} feedback from ${updated.visitorName}`,
    });

    return { id, isVisible: updated.isVisible };
  }

  async deleteFeedback(id: string, actorId: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundDomainError('Feedback item not found.');
    }
    const deleted = await this.feedbackModel.findByIdAndDelete(id).exec();
    if (!deleted) throw new NotFoundDomainError('Feedback item not found.');

    await this.auditLog.record({
      actorId,
      action: 'feedback.delete',
      entityType: 'feedback',
      entityId: id,
      summary: `Deleted feedback from ${deleted.visitorName}`,
    });

    return { deleted: true };
  }
}

@ApiTags('Public Analytics & Feedback')
@Controller('api/v1')
export class PublicAnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Post('analytics/session')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  async upsertSession(@Body() dto: UpsertVisitorSessionDto, @Req() req: Request) {
    const data = await this.analytics.upsertSession(dto, req.headers['user-agent']);
    return { data };
  }

  @Post('analytics/event')
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @HttpCode(HttpStatus.ACCEPTED)
  async trackEvent(@Body() dto: TrackAnalyticsEventDto, @Req() req: Request) {
    const data = await this.analytics.trackEvent(dto, req.headers['user-agent']);
    return { data };
  }

  @Get('feedback/public')
  async listPublicFeedback() {
    const data = await this.analytics.listPublicFeedback();
    return { data };
  }

  @Post('feedback')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(HttpStatus.CREATED)
  async submitFeedback(@Body() dto: SubmitFeedbackDto) {
    const data = await this.analytics.submitFeedback(dto);
    return { data };
  }
}

@ApiTags('Admin Analytics & Feedback')
@Controller('api/v1/admin')
@UseGuards(OwnerAuthGuard)
export class AdminAnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get('analytics')
  async getAnalytics() {
    const data = await this.analytics.getAdminAnalyticsSummary();
    return { data };
  }

  @Get('feedback')
  async listFeedback() {
    const data = await this.analytics.listAdminFeedback();
    return { data };
  }

  @Patch('feedback/:id')
  @UseGuards(CsrfGuard)
  async toggleFeedback(
    @Param('id') id: string,
    @Body() dto: ToggleFeedbackVisibilityDto,
    @Req() req: Request,
  ) {
    const data = await this.analytics.toggleFeedbackVisibility(
      id,
      dto.isVisible,
      req.owner!.adminUserId,
    );
    return { data };
  }

  @Delete('feedback/:id')
  @UseGuards(CsrfGuard)
  async deleteFeedback(@Param('id') id: string, @Req() req: Request) {
    const data = await this.analytics.deleteFeedback(id, req.owner!.adminUserId);
    return { data };
  }
}

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: VisitorSession.name, schema: VisitorSessionSchema },
      { name: AnalyticsEvent.name, schema: AnalyticsEventSchema },
      { name: VisitorFeedback.name, schema: VisitorFeedbackSchema },
    ]),
  ],
  controllers: [PublicAnalyticsController, AdminAnalyticsController],
  providers: [AnalyticsService],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
