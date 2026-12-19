import { Injectable, LoggerService } from '@nestjs/common';

const REDACTED_KEYS = new Set([
  'password',
  'passwordhash',
  'newpassword',
  'currentpassword',
  'cookie',
  'set-cookie',
  'authorization',
  'x-csrf-token',
  'csrfsecret',
  'csrftoken',
  'token',
  'tokenhash',
  'secret',
  'mfasecret',
  'mfasecretenc',
  'mongodb_uri',
]);

export function redactSensitive(value: unknown, depth = 0): unknown {
  if (depth > 5 || value === null || value === undefined) {
    return value;
  }
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactSensitive(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (REDACTED_KEYS.has(k.toLowerCase())) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = redactSensitive(v, depth + 1);
      }
    }
    return out;
  }
  return '[UNSERIALIZABLE]';
}

@Injectable()
export class StructuredLogger implements LoggerService {
  private write(level: string, message: unknown, context?: string, extra?: unknown) {
    const entry = {
      timestamp: new Date().toISOString(),
      level,
      service: 'portfolio-api',
      context: context ?? 'Application',
      message: typeof message === 'string' ? message : redactSensitive(message),
      ...(extra !== undefined ? { extra: redactSensitive(extra) } : {}),
    };
    const serialized = JSON.stringify(entry);
    if (level === 'error') {
      process.stderr.write(`${serialized}\n`);
    } else {
      process.stdout.write(`${serialized}\n`);
    }
  }

  log(message: unknown, context?: string) {
    this.write('info', message, context);
  }

  error(message: unknown, trace?: string, context?: string) {
    this.write('error', message, context, trace ? { trace } : undefined);
  }

  warn(message: unknown, context?: string) {
    this.write('warn', message, context);
  }

  debug(message: unknown, context?: string) {
    this.write('debug', message, context);
  }

  verbose(message: unknown, context?: string) {
    this.write('debug', message, context);
  }
}
