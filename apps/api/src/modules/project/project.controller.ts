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
import { ReorderIdsDto } from '../experience/experience.service';
import { ProjectService, UpsertProjectDto } from './project.service';

@ApiTags('projects')
@Controller('api/v1/projects')
export class PublicProjectController {
  constructor(private readonly service: ProjectService) {}

  @Get()
  @Header('Cache-Control', 'public, max-age=60, stale-while-revalidate=300')
  async list(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('featured') featured?: string,
  ) {
    return this.service.listPublic({ page, limit, featured });
  }

  @Get(':slug')
  @Header('Cache-Control', 'public, max-age=60, stale-while-revalidate=300')
  async getBySlug(@Param('slug') slug: string) {
    return { data: await this.service.getPublicBySlug(slug) };
  }
}

@ApiTags('admin-projects')
@Controller('api/v1/admin/projects')
@UseGuards(OwnerAuthGuard, CsrfGuard)
export class AdminProjectController {
  constructor(private readonly service: ProjectService) {}

  @Get()
  async list(@Query('status') status?: string) {
    return { data: await this.service.listAdmin(status) };
  }

  @Post()
  async create(@Body() dto: UpsertProjectDto, @Req() req: Request) {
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
  async update(@Param('id') id: string, @Body() dto: UpsertProjectDto, @Req() req: Request) {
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
