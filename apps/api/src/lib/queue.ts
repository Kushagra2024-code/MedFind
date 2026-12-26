import PgBoss from 'pg-boss';
import { env } from '@medifind/config';
import { logger } from './logger.js';

let bossInstance: PgBoss | null = null;
let started = false;

/**
 * Initializes the shared pg-boss job producer for non-test environments.
 */
export async function startQueue(): Promise<void> {
  if (process.env.NODE_ENV === 'test' || started) {
    return;
  }

  try {
    const boss = new PgBoss({
      connectionString: env.DATABASE_URL,
      max: 3,
    });

    boss.on('error', (err) => {
      logger.error('pg_boss_producer_error', { error: err.message });
    });

    await boss.start();
    bossInstance = boss;
    started = true;
    logger.info('pg_boss_producer_started');
  } catch (err) {
    logger.warn('pg_boss_producer_start_failed', {
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

/**
 * Gracefully stops the shared pg-boss producer during shutdown.
 */
export async function stopQueue(): Promise<void> {
  if (!bossInstance || !started) {
    return;
  }

  try {
    await bossInstance.stop({ graceful: true });
    logger.info('pg_boss_producer_stopped');
  } catch (err) {
    logger.error('pg_boss_producer_stop_error', {
      error: err instanceof Error ? err.message : String(err),
    });
  } finally {
    bossInstance = null;
    started = false;
  }
}

/**
 * Enqueues a background job onto pg-boss if active.
 * Safely no-ops in tests or when queue producer is not started.
 */
export async function enqueueJob<T extends object>(
  queueName: string,
  data: T,
  options?: PgBoss.SendOptions
): Promise<string | null> {
  if (!bossInstance || !started) {
    return null;
  }

  try {
    return await bossInstance.send(queueName, data, options ?? {});
  } catch (err) {
    logger.warn('pg_boss_enqueue_failed', {
      queueName,
      error: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}
