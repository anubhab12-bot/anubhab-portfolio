import { Injectable, NestMiddleware } from '@nestjs/common';
import type { Request, Response, NextFunction } from 'express';

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function sanitizeNoSqlKeys<T>(input: T): T {
  if (input === null || input === undefined || typeof input !== 'object') {
    return input;
  }
  if (Array.isArray(input)) {
    return input.map((item) => sanitizeNoSqlKeys(item)) as unknown as T;
  }
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (key.startsWith('$') || key.includes('.') || DANGEROUS_KEYS.has(key)) {
      continue;
    }
    clean[key] = sanitizeNoSqlKeys(value);
  }
  return clean as T;
}

@Injectable()
export class NoSqlSanitizeMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction) {
    if (req.body && typeof req.body === 'object') {
      req.body = sanitizeNoSqlKeys(req.body);
    }
    if (req.params && typeof req.params === 'object') {
      req.params = sanitizeNoSqlKeys(req.params);
    }
    // Express 5 defines req.query as a getter on the prototype; sanitize in place if mutable object.
    if (req.query && typeof req.query === 'object') {
      const q = req.query as Record<string, unknown>;
      for (const key of Object.keys(q)) {
        if (key.startsWith('$') || key.includes('.') || DANGEROUS_KEYS.has(key)) {
          delete q[key];
        } else {
          q[key] = sanitizeNoSqlKeys(q[key]);
        }
      }
    }
    next();
  }
}
