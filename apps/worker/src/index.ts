import PgBoss from 'pg-boss';
import { env } from '@medifind/config';
import { prisma } from '@medifind/db';
import { analyticsRollupHandler } from './jobs/analytics.rollup.js';
import { equivalenceRecomputeHandler } from './jobs/equivalence.recompute.js';
import { importOfficialPricesHandler } from './jobs/import.officialPrices.js';
import { processUploadHandler } from './jobs/inventory.processUpload.js';
import { notifySendHandler } from './jobs/notify.send.js';
import { requestsBroadcastHandler } from './jobs/requests.broadcast.js';
import { retentionPurgeHandler } from './jobs/retention.purge.js';

export async function startWorker() {
  // eslint-disable-next-line no-console
  console.info('🛠️ Initializing MediFind pg-boss worker...');

  const boss = new PgBoss({
    connectionString: env.DATABASE_URL,
    max: 10,
  });

  boss.on('error', (error) => {
    // eslint-disable-next-line no-console
    console.error('pg-boss error:', error);
  });

  try {
    await boss.start();
    // eslint-disable-next-line no-console
    console.info('✅ pg-boss started successfully');

    // Register Job Handlers
    await boss.work('inventory.process_upload', async (job) => {
      await processUploadHandler(job as any);
    });

    await boss.work('equivalence.recompute', async (job) => {
      await equivalenceRecomputeHandler(job as any);
    });

    await boss.work('import.official_prices', async (job) => {
      await importOfficialPricesHandler(job as any);
    });

    await boss.work('notify.send', async (job) => {
      await notifySendHandler(job as any);
    });

    await boss.work('requests.broadcast', async (job) => {
      await requestsBroadcastHandler(job as any);
    });

    await boss.work('retention.purge', async () => {
      await retentionPurgeHandler();
    });

    await boss.work('analytics.rollup', async () => {
      await analyticsRollupHandler();
    });

    // Schedule Recurring Cron Jobs
    await boss.schedule('analytics.rollup', '0 * * * *'); // Hourly
    await boss.schedule('retention.purge', '0 3 * * *'); // Daily at 3 AM

    // eslint-disable-next-line no-console
    console.info('🚀 All background job queues and schedules registered successfully');

    const shutdown = async () => {
      // eslint-disable-next-line no-console
      console.info('Gracefully stopping pg-boss worker...');
      await Promise.allSettled([boss.stop(), prisma.$disconnect()]);
      process.exit(0);
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Failed to start worker process:', err);
    if (env.NODE_ENV === 'production') {
      process.exit(1);
    }
  }

  return boss;
}

if (process.env.NODE_ENV !== 'test') {
  startWorker().catch((err) => {
    // eslint-disable-next-line no-console
    console.error('Worker failed to start:', err);
  });
}
