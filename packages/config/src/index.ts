import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import dotenv from 'dotenv';
import { z } from 'zod';

// Automatically locate and load .env file from current directory or monorepo root
function loadEnv(): void {
  const envPath = path.resolve(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
    return;
  }

  // Check parent directories up to 3 levels for monorepo root .env
  let currentDir = process.cwd();
  for (let i = 0; i < 3; i++) {
    const parentEnv = path.resolve(currentDir, '..', '.env');
    if (fs.existsSync(parentEnv)) {
      dotenv.config({ path: parentEnv });
      return;
    }
    currentDir = path.resolve(currentDir, '..');
  }

  dotenv.config();
}

loadEnv();

/**
 * Zod schema for environment variables with strict validation.
 */
export const envSchema = z
  .object({
    // Environment & Server
    NODE_ENV: z
      .enum(['development', 'production', 'test'])
      .default('development'),
    PORT: z
      .preprocess(
        (val) => (val !== undefined && val !== '' ? parseInt(String(val), 10) : 3001),
        z.number().int().positive()
      )
      .default(3001),
    CORS_ORIGIN: z.string().default('http://localhost:5173'),

    // Database (PostgreSQL with PostGIS)
    DATABASE_URL: z
      .string()
      .min(1, 'DATABASE_URL is required')
      .default('postgresql://medifind:medifind_dev@localhost:5432/medifind?schema=public'),

    // Cache / Queue / Rate Limiting (Redis - Optional)
    REDIS_URL: z.string().optional(),

    // Authentication & Security
    JWT_SECRET: z
      .string()
      .min(1, 'JWT_SECRET is required')
      .default('dev-jwt-secret-key-must-be-replaced-in-production-min-32-chars'),
    JWT_ACCESS_SECRET: z
      .string()
      .min(1, 'JWT_ACCESS_SECRET is required')
      .default('dev-jwt-secret-key-must-be-replaced-in-production-min-32-chars'),
    JWT_REFRESH_SECRET: z
      .string()
      .min(1, 'JWT_REFRESH_SECRET is required')
      .default('dev-jwt-refresh-secret-must-be-replaced-in-production-32-chars'),
    JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
    JWT_REFRESH_EXPIRES_DAYS: z.coerce.number().int().positive().default(30),
    BCRYPT_ROUNDS: z
      .preprocess(
        (val) => (val !== undefined && val !== '' ? parseInt(String(val), 10) : 12),
        z.number().int().min(4).max(31)
      )
      .default(12),

    // OAuth 2.0 (Google)
    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),

    // AI / LLM (Gemini)
    GEMINI_API_KEY: z.string().optional(),
    GEMINI_MODEL: z.string().default('gemini-4-hydrogen'),

    // Object Storage (Cloudflare R2 / S3 / MinIO)
    STORAGE_ENDPOINT: z.string().optional(),
    STORAGE_ACCESS_KEY: z.string().optional(),
    STORAGE_SECRET_KEY: z.string().optional(),
    STORAGE_BUCKET: z.string().default('medifind-uploads'),
    MAX_UPLOAD_SIZE_MB: z
      .preprocess(
        (val) => (val !== undefined && val !== '' ? parseInt(String(val), 10) : 10),
        z.number().int().positive()
      )
      .default(10),

    // Web Push Notifications (VAPID)
    VAPID_PUBLIC_KEY: z.string().optional(),
    VAPID_PRIVATE_KEY: z.string().optional(),
    VAPID_SUBJECT: z.string().default('mailto:admin@medifind.in'),

    // Email Service (Resend / Brevo / SMTP)
    EMAIL_API_KEY: z.string().optional(),
    EMAIL_FROM: z.string().default('noreply@medifind.in'),

    // App Feature Toggles & System Config
    DEMO_MODE: z
      .preprocess((val) => {
        if (typeof val === 'boolean') return val;
        if (typeof val === 'string') {
          const lower = val.toLowerCase().trim();
          return lower === 'true' || lower === '1';
        }
        return false;
      }, z.boolean())
      .default(false),
    EQUIVALENCE_ENGINE_VERSION: z
      .preprocess(
        (val) => (val !== undefined && val !== '' ? parseInt(String(val), 10) : 1),
        z.number().int().positive()
      )
      .default(1),
  })
  .superRefine((data, ctx) => {
    // Fail fast in production if critical variables are missing or insecure
    if (data.NODE_ENV === 'production') {
      const isDevSecret =
        data.JWT_SECRET.includes('dev-jwt-secret') || data.JWT_SECRET.length < 32;
      if (isDevSecret) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_SECRET'],
          message:
            'A secure JWT_SECRET (>= 32 characters) must be configured in production (e.g. generate with `openssl rand -hex 32`)',
        });
      }

      const isDevAccessSecret =
        data.JWT_ACCESS_SECRET.includes('dev-jwt-secret') || data.JWT_ACCESS_SECRET.length < 32;
      if (isDevAccessSecret) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_ACCESS_SECRET'],
          message:
            'A secure JWT_ACCESS_SECRET (>= 32 characters) must be configured in production (e.g. generate with `openssl rand -hex 32`)',
        });
      }

      const isDevRefreshSecret =
        data.JWT_REFRESH_SECRET.includes('dev-jwt-refresh') ||
        data.JWT_REFRESH_SECRET.length < 32;
      if (isDevRefreshSecret) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_REFRESH_SECRET'],
          message:
            'A secure JWT_REFRESH_SECRET (>= 32 characters) must be configured in production (e.g. generate with `openssl rand -hex 32`)',
        });
      }

      if (
        !data.DATABASE_URL ||
        data.DATABASE_URL.includes('localhost') ||
        data.DATABASE_URL.includes('medifind_dev')
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['DATABASE_URL'],
          message: 'A production DATABASE_URL connection string is required',
        });
      }
    }
  });

export type Env = z.infer<typeof envSchema>;

/**
 * Validates environment variables against the schema and returns the parsed config.
 * Throws immediately with a formatted error message if validation fails.
 */
export function validateConfig(customEnv: Record<string, unknown> = process.env): Env {
  const result = envSchema.safeParse(customEnv);

  if (!result.success) {
    const errorMessages = result.error.issues
      .map((issue) => `  ✖ [${issue.path.join('.') || 'root'}]: ${issue.message}`)
      .join('\n');

    throw new Error(
      `\n❌ Invalid environment configuration:\n${errorMessages}\n\n` +
        `Please check your .env file or deployment environment variables against .env.example.\n`
    );
  }

  return result.data;
}

/**
 * Strongly typed application environment configuration.
 * Validates immediately upon module import and fails fast if invalid.
 */
export const env: Env = validateConfig(process.env);

// Helper flags
export const isDevelopment: boolean = env.NODE_ENV === 'development';
export const isProduction: boolean = env.NODE_ENV === 'production';
export const isTest: boolean = env.NODE_ENV === 'test';
export const isDemoMode: boolean = env.DEMO_MODE;
