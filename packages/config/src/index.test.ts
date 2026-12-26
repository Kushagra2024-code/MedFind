import { describe, expect, it } from 'vitest';
import { validateConfig } from './index.js';

describe('@medifind/config', () => {
  it('parses valid development configuration with defaults', () => {
    const config = validateConfig({
      NODE_ENV: 'development',
    });

    expect(config.NODE_ENV).toBe('development');
    expect(config.PORT).toBe(3001);
    expect(config.CORS_ORIGIN).toBe('http://localhost:5173');
    expect(config.DEMO_MODE).toBe(false);
    expect(config.EQUIVALENCE_ENGINE_VERSION).toBe(1);
    expect(config.BCRYPT_ROUNDS).toBe(12);
    expect(config.MAX_UPLOAD_SIZE_MB).toBe(10);
    expect(config.DATABASE_URL).toBeDefined();
    expect(config.JWT_SECRET).toBeDefined();
  });

  it('correctly coerces strings to numbers and booleans', () => {
    const config = validateConfig({
      NODE_ENV: 'test',
      PORT: '4000',
      DEMO_MODE: 'true',
      BCRYPT_ROUNDS: '10',
      MAX_UPLOAD_SIZE_MB: '25',
      EQUIVALENCE_ENGINE_VERSION: '2',
    });

    expect(config.PORT).toBe(4000);
    expect(config.DEMO_MODE).toBe(true);
    expect(config.BCRYPT_ROUNDS).toBe(10);
    expect(config.MAX_UPLOAD_SIZE_MB).toBe(25);
    expect(config.EQUIVALENCE_ENGINE_VERSION).toBe(2);
  });

  it('fails fast in production mode if production secrets are missing or insecure', () => {
    expect(() =>
      validateConfig({
        NODE_ENV: 'production',
        // using dev default secrets and localhost DB
        DATABASE_URL: 'postgresql://medifind:medifind_dev@localhost:5432/medifind',
        JWT_SECRET: 'dev-jwt-secret-key-must-be-replaced-in-production-min-32-chars',
        JWT_REFRESH_SECRET: 'dev-jwt-refresh-secret-must-be-replaced-in-production-32-chars',
      })
    ).toThrowError(/Invalid environment configuration/);
  });

  it('fails fast in production mode when JWT_ACCESS_SECRET uses dev default or is short', () => {
    expect(() =>
      validateConfig({
        NODE_ENV: 'production',
        DATABASE_URL: 'postgresql://prod_user:strongpassword@db.production.medifind.internal:5432/medifind_prod?sslmode=require',
        JWT_SECRET: 'a-super-secure-production-jwt-secret-string-at-least-32-chars',
        JWT_REFRESH_SECRET: 'a-super-secure-production-refresh-secret-at-least-32-chars',
      })
    ).toThrowError(/JWT_ACCESS_SECRET/);
  });

  it('passes in production mode when valid production secrets are provided', () => {
    const prodConfig = validateConfig({
      NODE_ENV: 'production',
      DATABASE_URL: 'postgresql://prod_user:strongpassword@db.production.medifind.internal:5432/medifind_prod?sslmode=require',
      JWT_SECRET: 'a-super-secure-production-jwt-secret-string-at-least-32-chars',
      JWT_ACCESS_SECRET: 'a-super-secure-production-access-secret-at-least-32-chars',
      JWT_REFRESH_SECRET: 'a-super-secure-production-refresh-secret-at-least-32-chars',
    });

    expect(prodConfig.NODE_ENV).toBe('production');
    expect(prodConfig.PORT).toBe(3001);
  });
});
