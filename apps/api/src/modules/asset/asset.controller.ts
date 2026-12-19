import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import type { AssetCategory, AssetVisibility } from '@portfolio/shared-types';
import { DomainError } from '../../shared-kernel/domain-errors';
import { CsrfGuard } from '../auth/csrf.guard';
import { OwnerAuthGuard } from '../auth/owner-auth.guard';
import { AssetService, UpdateAssetDto } from './asset.service';

const ALLOWED_CATEGORIES = new Set<AssetCategory>([
  'avatar',
  'hero',
  'project',
  'certificate',
  'resume',
  'og',
]);

@ApiTags('assets')
@Controller('api/v1/assets')
export class PublicAssetsController {
  constructor(private readonly assetService: AssetService) {}

  @Get('public/:id')
  async servePublicAsset(@Param('id') id: string, @Res() res: Response) {
    const { asset, stream } = await this.assetService.getPublicFileStream(id);
    res.setHeader('Content-Type', asset.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    if (asset.mimeType === 'application/pdf') {
      res.setHeader('Content-Disposition', `attachment; filename="${asset.displayName}"`);
    } else {
      res.setHeader('Content-Disposition', 'inline');
    }
    stream.pipe(res);
  }
}

@ApiTags('admin-assets')
@Controller('api/v1/admin/assets')
@UseGuards(OwnerAuthGuard, CsrfGuard)
export class AdminAssetsController {
  constructor(private readonly assetService: AssetService) {}

  @Get()
  async list(@Query('category') category?: string) {
    return { data: await this.assetService.listAdmin(category) };
  }

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 12 * 1024 * 1024, // Hard transport ceiling; exact category cap enforced in AssetService
      },
    }),
  )
  async upload(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body('category') rawCategory: string | undefined,
    @Body('visibility') rawVisibility: string | undefined,
    @Body('altText') altText: string | undefined,
    @Body('displayName') displayName: string | undefined,
    @Req() req: Request,
  ) {
    if (!file) {
      throw new DomainError('FILE_REQUIRED', 'A file upload is required.', 400);
    }
    const category = (rawCategory ?? 'project') as AssetCategory;
    if (!ALLOWED_CATEGORIES.has(category)) {
      throw new DomainError('INVALID_CATEGORY', 'Unsupported asset category.', 400);
    }
    const visibility: AssetVisibility = rawVisibility === 'public' ? 'public' : 'private';

    const data = await this.assetService.upload({
      file,
      actorId: req.owner!.adminUserId,
      category,
      visibility,
      altText,
      displayName,
      correlationId: req.correlationId,
      ip: req.ip,
    });
    return { data };
  }

  @Get(':id/download')
  async downloadPrivate(@Param('id') id: string, @Res() res: Response) {
    const { asset, stream } = await this.assetService.getAdminFileStream(id);
    res.setHeader('Content-Type', asset.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Disposition', `inline; filename="${asset.displayName}"`);
    stream.pipe(res);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateAssetDto, @Req() req: Request) {
    const data = await this.assetService.updateMetadata(
      id,
      dto,
      req.owner!.adminUserId,
      req.correlationId,
      req.ip,
    );
    return { data };
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Req() req: Request) {
    return {
      data: await this.assetService.remove(id, req.owner!.adminUserId, req.correlationId, req.ip),
    };
  }
}
