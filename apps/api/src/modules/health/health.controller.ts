import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import type { Connection } from 'mongoose';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  @Get('live')
  getLiveness() {
    return { status: 'ok' };
  }

  @Get('ready')
  async getReadiness(@Res() res: Response) {
    if (this.connection.readyState !== 1) {
      res
        .status(HttpStatus.SERVICE_UNAVAILABLE)
        .json({ status: 'degraded', database: 'unavailable' });
      return;
    }
    try {
      await this.connection.db?.admin().ping();
      res.status(HttpStatus.OK).json({ status: 'ready', database: 'connected' });
    } catch {
      res
        .status(HttpStatus.SERVICE_UNAVAILABLE)
        .json({ status: 'degraded', database: 'unavailable' });
    }
  }
}
