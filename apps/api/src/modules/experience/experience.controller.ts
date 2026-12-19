import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CsrfGuard } from '../auth/csrf.guard';
import { OwnerAuthGuard } from '../auth/owner-auth.guard';
import { ExperienceService, ReorderIdsDto, UpsertExperienceDto } from './experience.service';

@ApiTags('experiences')
@Controller('api/v1/experiences')
export class PublicExperienceController {
  constructor(private readonly service: ExperienceService) {}

  @Get()
  @Header('Cache-Control', 'public, max-age=60, stale-while-revalidate=300')
  async list(@Query('page') page?: string, @Query('limit') limit?: string) {
    return this.service.listPublic({ page, limit });
  }
}

@ApiTags('admin-experiences')
@Controller('api/v1/admin/experiences')
@UseGuards(OwnerAuthGuard, CsrfGuard)
export class AdminExperienceController {
  constructor(private readonly service: ExperienceService) {}

  @Get()
  async list(@Query('status') status?: string) {
    return { data: await this.service.listAdmin(status) };
  }

  @Get(':id')
  async getById(@Param('id') id: string) {
    return { data: await this.service.getAdminById(id) };
  }

  @Post()
  async create(@Body() dto: UpsertExperienceDto, @Req() req: Request) {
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
  async update(@Param('id') id: string, @Body() dto: UpsertExperienceDto, @Req() req: Request) {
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
