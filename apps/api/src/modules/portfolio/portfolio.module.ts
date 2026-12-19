import { Controller, Get, Header, Module, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { AdminOverviewCountsDto, PublicPortfolioPayloadDto } from '@portfolio/shared-types';
import { AssetService } from '../asset/asset.service';
import { AuditLogService } from '../audit-log/audit-log.service';
import { OwnerAuthGuard } from '../auth/owner-auth.guard';
import { CertificationModule, CertificationService } from '../certification/certification.module';
import { ContactModule, ContactService } from '../contact/contact.module';
import { EducationModule, EducationService } from '../education/education.module';
import { ExperienceModule } from '../experience/experience.module';
import { ExperienceService } from '../experience/experience.service';
import { ProfileModule } from '../profile/profile.module';
import { ProfileService } from '../profile/profile.service';
import { ProjectModule } from '../project/project.module';
import { ProjectService } from '../project/project.service';
import { SiteSettingsService } from '../site-settings/site-settings.service';
import { SkillModule } from '../skill/skill.module';
import { SkillService } from '../skill/skill.service';

@ApiTags('portfolio')
@Controller('api/v1/portfolio')
export class PublicPortfolioController {
  constructor(
    private readonly profileService: ProfileService,
    private readonly siteSettingsService: SiteSettingsService,
    private readonly experienceService: ExperienceService,
    private readonly skillService: SkillService,
    private readonly projectService: ProjectService,
    private readonly educationService: EducationService,
    private readonly certificationService: CertificationService,
  ) {}

  @Get()
  @Header('Cache-Control', 'public, max-age=60, stale-while-revalidate=300')
  async getPortfolio(): Promise<{ data: PublicPortfolioPayloadDto }> {
    const [profile, siteSettings, experiences, skills, projects, education, certifications] =
      await Promise.all([
        this.profileService.getPublic(),
        this.siteSettingsService.getPublic(),
        this.experienceService.listAllPublished(),
        this.skillService.listPublic(),
        this.projectService.listAllPublished(),
        this.educationService.listPublic(),
        this.certificationService.listPublic(),
      ]);

    return {
      data: {
        profile,
        siteSettings,
        experiences,
        skills,
        projects,
        education,
        certifications,
        generatedAt: new Date().toISOString(),
      },
    };
  }
}

@ApiTags('admin-dashboard')
@Controller('api/v1/admin')
@UseGuards(OwnerAuthGuard)
export class AdminDashboardController {
  constructor(
    private readonly profileService: ProfileService,
    private readonly siteSettingsService: SiteSettingsService,
    private readonly experienceService: ExperienceService,
    private readonly skillService: SkillService,
    private readonly projectService: ProjectService,
    private readonly educationService: EducationService,
    private readonly certificationService: CertificationService,
    private readonly assetService: AssetService,
    private readonly contactService: ContactService,
    private readonly auditLogService: AuditLogService,
  ) {}

  @Get('overview')
  async getOverview(): Promise<{
    data: {
      counts: AdminOverviewCountsDto;
      recentAudit: Awaited<ReturnType<AuditLogService['list']>>['data'];
    };
  }> {
    const [
      profileStatus,
      experiences,
      skills,
      projects,
      education,
      certifications,
      assetsTotal,
      unreadMessages,
      audit,
    ] = await Promise.all([
      this.profileService.getStatus(),
      this.experienceService.getStatusCounts(),
      this.skillService.getStatusCounts(),
      this.projectService.getStatusCounts(),
      this.educationService.getStatusCounts(),
      this.certificationService.getStatusCounts(),
      this.assetService.countAll(),
      this.contactService.countUnread(),
      this.auditLogService.list({ page: 1, limit: 8 }),
    ]);

    return {
      data: {
        counts: {
          profileStatus,
          experiences,
          skills,
          projects,
          education,
          certifications,
          assetsTotal,
          unreadMessages,
        },
        recentAudit: audit.data,
      },
    };
  }

  @Get('portfolio/preview')
  async getPreview(): Promise<{ data: PublicPortfolioPayloadDto }> {
    const [profile, siteSettings, experiences, skills, projects, education, certifications] =
      await Promise.all([
        this.profileService.getPreview(),
        this.siteSettingsService.getPublic(),
        this.experienceService.listPreview(),
        this.skillService.listPreview(),
        this.projectService.listPreview(),
        this.educationService.listPreview(),
        this.certificationService.listPreview(),
      ]);

    return {
      data: {
        profile,
        siteSettings,
        experiences,
        skills,
        projects,
        education,
        certifications,
        generatedAt: new Date().toISOString(),
      },
    };
  }

  @Get('audit-logs')
  async getAuditLogs(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('entityType') entityType?: string,
    @Query('action') action?: string,
  ) {
    return this.auditLogService.list({ page, limit, entityType, action });
  }
}

@Module({
  imports: [
    ProfileModule,
    ExperienceModule,
    SkillModule,
    ProjectModule,
    EducationModule,
    CertificationModule,
    ContactModule,
  ],
  controllers: [PublicPortfolioController, AdminDashboardController],
})
export class PortfolioModule {}
