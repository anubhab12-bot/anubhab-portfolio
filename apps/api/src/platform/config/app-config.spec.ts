import { validateAndBuildConfig } from './app-config';

describe('app-config validation', () => {
  const baseEnv = {
    MONGODB_URI: 'mongodb://127.0.0.1:27017/test',
    SESSION_SECRET: 'a-very-long-random-session-secret-32-chars-min',
  };

  it('builds valid config with safe defaults', () => {
    const cfg = validateAndBuildConfig(baseEnv);
    expect(cfg.port).toBe(3000);
    expect(cfg.swaggerEnabled).toBe(true);
    expect(cfg.cookieSecure).toBe(false);
  });

  it('forces secure cookies and disables swagger in production', () => {
    const cfg = validateAndBuildConfig({
      ...baseEnv,
      NODE_ENV: 'production',
      SWAGGER_ENABLED: 'true',
    });
    expect(cfg.cookieSecure).toBe(true);
    expect(cfg.swaggerEnabled).toBe(false);
  });

  it('fails fast when SESSION_SECRET is too short', () => {
    expect(() =>
      validateAndBuildConfig({
        ...baseEnv,
        SESSION_SECRET: 'too-short',
      }),
    ).toThrow(/SESSION_SECRET/);
  });
});
