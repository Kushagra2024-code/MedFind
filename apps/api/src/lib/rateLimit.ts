import rateLimit, { type RateLimitRequestHandler } from 'express-rate-limit';
import { Redis } from 'ioredis';
import { RedisStore, type RedisReply } from 'rate-limit-redis';
import { env } from '@medifind/config';
import { logger } from './logger.js';

let redisClient: Redis | null = null;
let redisErrorLogged = false;

function getRedisClient(): Redis | null {
  if (process.env.NODE_ENV === 'test' || !env.REDIS_URL) {
    return null;
  }

  if (!redisClient) {
    redisClient = new Redis(env.REDIS_URL, {
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1,
      retryStrategy: (times) => Math.min(times * 500, 10000),
    });

    redisClient.on('error', (err) => {
      if (!redisErrorLogged) {
        redisErrorLogged = true;
        logger.warn('redis_rate_limit_unavailable', { error: err.message });
      }
    });

    redisClient.on('ready', () => {
      redisErrorLogged = false;
      logger.info('redis_rate_limit_connected');
    });
  }

  return redisClient;
}

export interface CreateRateLimiterOptions {
  prefix: string;
  windowMs: number;
  max: number;
  message: Record<string, unknown>;
  skipInTest?: boolean;
}

/**
 * Creates a distributed Express rate limiter backed by Redis when REDIS_URL is configured,
 * safely falling back to in-memory storage when Redis is unset or unavailable.
 */
export function createRateLimiter(opts: CreateRateLimiterOptions): RateLimitRequestHandler {
  const client = getRedisClient();

  return rateLimit({
    windowMs: opts.windowMs,
    max: opts.max,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    skip: opts.skipInTest ? () => process.env.NODE_ENV === 'test' : undefined,
    message: opts.message,
    ...(client
      ? {
          store: new RedisStore({
            prefix: `rl:${opts.prefix}:`,
            sendCommand: (command: string, ...args: string[]) =>
              client.call(command, ...args) as Promise<RedisReply>,
          }),
        }
      : {}),
  });
}

/**
 * Cleanly closes the shared Redis client on process shutdown.
 */
export async function disconnectRedis(): Promise<void> {
  if (!redisClient) return;
  try {
    await redisClient.quit();
  } catch {
    redisClient.disconnect();
  } finally {
    redisClient = null;
  }
}
