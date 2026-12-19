import { Body, Controller, Get, Header, Put, Req, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CsrfGuard } from '../auth/csrf.guard';
import { OwnerAuthGuard } from '../auth/owner-auth.guard';
import { UpdateSiteSettingsDto } from './site-settings.dto';
import { SiteSettingsService } from './site-settings.service';

@ApiTags('site-settings')
@Controller('api/v1/site-settings')
export class PublicSiteSettingsController {
  constructor(private readonly settingsService: SiteSettingsService) {}

  @Get('public')
  @Header('Cache-Control', 'public, max-age=60, stale-while-revalidate=300')
  async getPublic() {
    return { data: await this.settingsService.getPublic() };
  }
}

@ApiTags('admin-site-settings')
@Controller('api/v1/admin/site-settings')
@UseGuards(OwnerAuthGuard, CsrfGuard)
export class AdminSiteSettingsController {
  constructor(private readonly settingsService: SiteSettingsService) {}

  @Get()
  async getAdmin() {
    return { data: await this.settingsService.getAdmin() };
  }

  @Put()
  async update(@Body() dto: UpdateSiteSettingsDto, @Req() req: Request) {
    return {
      data: await this.settingsService.update(
        dto,
        req.owner!.adminUserId,
        req.correlationId,
        req.ip,
      ),
    };
  }
}
