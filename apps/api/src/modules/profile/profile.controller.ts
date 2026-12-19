import { Body, Controller, Get, Header, Patch, Put, Req, Res, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { NotFoundDomainError } from '../../shared-kernel/domain-errors';
import { AssetService } from '../asset/asset.service';
import { CsrfGuard } from '../auth/csrf.guard';
import { OwnerAuthGuard } from '../auth/owner-auth.guard';
import { UpdateProfileDto } from './profile.dto';
import { ProfileService } from './profile.service';

@ApiTags('profile')
@Controller('api/v1')
export class PublicProfileController {
  constructor(
    private readonly profileService: ProfileService,
    private readonly assetService: AssetService,
  ) {}

  @Get('profile')
  @Header('Cache-Control', 'public, max-age=60, stale-while-revalidate=300')
  async getPublicProfile() {
    return { data: await this.profileService.getPublic() };
  }

  @Get('resume')
  async downloadResume(@Res() res: Response) {
    const assetId = await this.profileService.getPublicResumeAssetId();
    if (!assetId) {
      throw new NotFoundDomainError('Published resume');
    }
    const { asset, stream } = await this.assetService.getPublicFileStream(assetId);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `attachment; filename="${asset.displayName}"`);
    res.setHeader('Cache-Control', 'public, max-age=300');
    stream.pipe(res);
  }
}

@ApiTags('admin-profile')
@Controller('api/v1/admin/profile')
@UseGuards(OwnerAuthGuard, CsrfGuard)
export class AdminProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Get()
  async getAdminProfile() {
    return { data: await this.profileService.getAdmin() };
  }

  @Put()
  async updateProfile(@Body() dto: UpdateProfileDto, @Req() req: Request) {
    return {
      data: await this.profileService.upsert(
        dto,
        req.owner!.adminUserId,
        req.correlationId,
        req.ip,
      ),
    };
  }

  @Patch('publish')
  async publish(@Req() req: Request) {
    return {
      data: await this.profileService.setPublication(
        'published',
        req.owner!.adminUserId,
        req.correlationId,
        req.ip,
      ),
    };
  }

  @Patch('unpublish')
  async unpublish(@Req() req: Request) {
    return {
      data: await this.profileService.setPublication(
        'draft',
        req.owner!.adminUserId,
        req.correlationId,
        req.ip,
      ),
    };
  }
}
