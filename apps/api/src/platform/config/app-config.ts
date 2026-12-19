import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  CORS_ALLOWED_ORIGINS: z.string().default('http://localhost:5173,http://127.0.0.1:5173'),
  PUBLIC_SITE_URL: z.string().url().default('http://localhost:5173'),
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET must be at least 32 characters long'),
  SESSION_COOKIE_NAME: z
    .string()
    .regex(/^[a-zA-Z0-9_-]+$/)
    .default('ap_session'),
  SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(168).default(24),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => (val === undefined ? undefined : val === 'true')),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  COOKIE_DOMAIN: z.string().optional().default(''),
  LOGIN_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(100).default(5),
  LOGIN_RATE_LIMIT_TTL_SECONDS: z.coerce.number().int().min(60).max(3600).default(900),
  LOGIN_MAX_FAILED_ATTEMPTS: z.coerce.number().int().min(1).max(20).default(5),
  LOGIN_LOCKOUT_MINUTES: z.coerce.number().int().min(1).max(1440).default(15),
  STORAGE_PROVIDER: z.enum(['local', 'cloudinary']).default('local'),
  LOCAL_STORAGE_ROOT: z.string().min(1).default('./storage-data'),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),
  MAX_IMAGE_UPLOAD_MB: z.coerce.number().min(0.5).max(20).default(5),
  MAX_RESUME_UPLOAD_MB: z.coerce.number().min(0.5).max(25).default(10),
  SWAGGER_ENABLED: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => (val === undefined ? undefined : val === 'true')),
});

export type AppConfig = {
  nodeEnv: 'development' | 'test' | 'production';
  isProduction: boolean;
  port: number;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  mongodbUri: string;
  corsAllowedOrigins: string[];
  publicSiteUrl: string;
  sessionSecret: string;
  sessionCookieName: string;
  sessionTtlHours: number;
  cookieSecure: boolean;
  cookieSameSite: 'lax' | 'strict' | 'none';
  cookieDomain?: string;
  loginRateLimitMax: number;
  loginRateLimitTtlSeconds: number;
  loginMaxFailedAttempts: number;
  loginLockoutMinutes: number;
  storageProvider: 'local' | 'cloudinary';
  localStorageRoot: string;
  cloudinary: {
    cloudName: string;
    apiKey: string;
    apiSecret: string;
  };
  maxImageUploadBytes: number;
  maxResumeUploadBytes: number;
  swaggerEnabled: boolean;
};

export const APP_CONFIG = Symbol('APP_CONFIG');

export function validateAndBuildConfig(raw: Record<string, unknown>): AppConfig {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${issues}`);
  }

  const data = parsed.data;
  const isProduction = data.NODE_ENV === 'production';

  if (isProduction && data.COOKIE_SECURE === false && process.env.COOKIE_SECURE === 'false') {
    throw new Error(
      'Invalid environment configuration: COOKIE_SECURE cannot be false in production',
    );
  }

  if (
    data.STORAGE_PROVIDER === 'cloudinary' &&
    (!data.CLOUDINARY_CLOUD_NAME.trim() ||
      !data.CLOUDINARY_API_KEY.trim() ||
      !data.CLOUDINARY_API_SECRET.trim())
  ) {
    throw new Error(
      'Invalid environment configuration: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET are required when STORAGE_PROVIDER=cloudinary',
    );
  }

  const origins = data.CORS_ALLOWED_ORIGINS.split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  return {
    nodeEnv: data.NODE_ENV,
    isProduction,
    port: data.PORT,
    logLevel: data.LOG_LEVEL,
    mongodbUri: data.MONGODB_URI,
    corsAllowedOrigins: origins,
    publicSiteUrl: data.PUBLIC_SITE_URL.replace(/\/+$/, ''),
    sessionSecret: data.SESSION_SECRET,
    sessionCookieName: data.SESSION_COOKIE_NAME,
    sessionTtlHours: data.SESSION_TTL_HOURS,
    cookieSecure: isProduction ? true : (data.COOKIE_SECURE ?? false),
    cookieSameSite: data.COOKIE_SAME_SITE,
    cookieDomain: data.COOKIE_DOMAIN ? data.COOKIE_DOMAIN.trim() : undefined,
    loginRateLimitMax: data.LOGIN_RATE_LIMIT_MAX,
    loginRateLimitTtlSeconds: data.LOGIN_RATE_LIMIT_TTL_SECONDS,
    loginMaxFailedAttempts: data.LOGIN_MAX_FAILED_ATTEMPTS,
    loginLockoutMinutes: data.LOGIN_LOCKOUT_MINUTES,
    storageProvider: data.STORAGE_PROVIDER,
    localStorageRoot: data.LOCAL_STORAGE_ROOT,
    cloudinary: {
      cloudName: data.CLOUDINARY_CLOUD_NAME.trim(),
      apiKey: data.CLOUDINARY_API_KEY.trim(),
      apiSecret: data.CLOUDINARY_API_SECRET.trim(),
    },
    maxImageUploadBytes: Math.floor(data.MAX_IMAGE_UPLOAD_MB * 1024 * 1024),
    maxResumeUploadBytes: Math.floor(data.MAX_RESUME_UPLOAD_MB * 1024 * 1024),
    swaggerEnabled: isProduction ? false : (data.SWAGGER_ENABLED ?? true),
  };
}
