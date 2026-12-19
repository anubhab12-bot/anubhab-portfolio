import { sanitizeNoSqlKeys } from './nosql-sanitize.middleware';
import { redactSensitive } from '../logging/structured-logger.service';

describe('security utilities', () => {
  it('strips MongoDB operator keys and prototype pollution keys recursively', () => {
    const payload = {
      email: 'owner@example.com',
      $ne: '',
      nested: {
        'a.b': 1,
        __proto__: { polluted: true },
        safe: 'ok',
      },
    };
    const result = sanitizeNoSqlKeys(payload) as Record<string, unknown>;
    expect(result).toEqual({
      email: 'owner@example.com',
      nested: { safe: 'ok' },
    });
  });

  it('redacts sensitive secrets from structured logs', () => {
    const redacted = redactSensitive({
      password: 'super-secret-password',
      cookie: 'ap_session=abc',
      safeField: 'hello',
      nested: { 'x-csrf-token': 'token123', action: 'login' },
    });
    expect(redacted).toEqual({
      password: '[REDACTED]',
      cookie: '[REDACTED]',
      safeField: 'hello',
      nested: { 'x-csrf-token': '[REDACTED]', action: 'login' },
    });
  });
});
