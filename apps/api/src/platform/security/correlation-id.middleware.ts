import { Injectable, NestMiddleware } from '@nestjs/common';
import { randomBytes } from 'crypto';
import type { Request, Response, NextFunction } from 'express';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      correlationId?: string;
    }
  }
}

const SAFE_CORRELATION_ID = /^[a-zA-Z0-9_-]{8,64}$/;

@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const incoming = req.header('x-correlation-id');
    const id =
      incoming && SAFE_CORRELATION_ID.test(incoming)
        ? incoming
        : `req_${randomBytes(12).toString('hex')}`;
    req.correlationId = id;
    res.setHeader('X-Correlation-Id', id);
    next();
  }
}
