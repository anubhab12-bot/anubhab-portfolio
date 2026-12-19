import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { DomainError } from '../../shared-kernel/domain-errors';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const correlationId = request.correlationId ?? 'unknown';

    if (exception instanceof DomainError) {
      response.status(exception.httpStatus).json({
        error: {
          code: exception.code,
          message: exception.message,
          ...(exception.details ? { details: exception.details } : {}),
          correlationId,
        },
      });
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const raw = exception.getResponse();
      let message = exception.message;
      let details: Array<{ field?: string; issue: string }> | undefined;

      if (typeof raw === 'object' && raw !== null) {
        const body = raw as Record<string, unknown>;
        if (Array.isArray(body.message)) {
          message = 'Validation failed.';
          details = body.message.map((item) => ({ issue: String(item) }));
        } else if (typeof body.message === 'string') {
          message = body.message;
        }
      }

      const code =
        status === HttpStatus.TOO_MANY_REQUESTS
          ? 'RATE_LIMITED'
          : status === HttpStatus.UNAUTHORIZED
            ? 'UNAUTHORIZED'
            : status === HttpStatus.FORBIDDEN
              ? 'FORBIDDEN'
              : status === HttpStatus.NOT_FOUND
                ? 'NOT_FOUND'
                : status === HttpStatus.BAD_REQUEST
                  ? 'VALIDATION_ERROR'
                  : 'HTTP_ERROR';

      response.status(status).json({
        error: {
          code,
          message,
          ...(details ? { details } : {}),
          correlationId,
        },
      });
      return;
    }

    // Handle Mongoose duplicate key error safely without exposing collection/index details.
    if (
      typeof exception === 'object' &&
      exception !== null &&
      (exception as { code?: number }).code === 11000
    ) {
      response.status(HttpStatus.CONFLICT).json({
        error: {
          code: 'CONFLICT',
          message: 'A record with the same unique value already exists.',
          correlationId,
        },
      });
      return;
    }

    // Handle Mongoose CastError (invalid ObjectId) safely.
    if (
      typeof exception === 'object' &&
      exception !== null &&
      (exception as { name?: string }).name === 'CastError'
    ) {
      response.status(HttpStatus.BAD_REQUEST).json({
        error: {
          code: 'INVALID_IDENTIFIER',
          message: 'Invalid identifier format.',
          correlationId,
        },
      });
      return;
    }

    this.logger.error(
      `Unhandled exception [${correlationId}] on ${request.method} ${request.path}`,
      exception instanceof Error ? exception.stack : undefined,
    );

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred.',
        correlationId,
      },
    });
  }
}
