import { prisma } from '@medifind/db';

export async function retentionPurgeHandler(): Promise<{
  expiredTokensPurged: number;
  oldSearchLogsPurged: number;
}> {
  // eslint-disable-next-line no-console
  console.info('🧹 Running daily retention purge job...');

  const now = new Date();

  // 1. Purge expired refresh tokens
  const tokenResult = await prisma.refreshToken.deleteMany({
    where: {
      expiresAt: { lt: now },
    },
  });

  // 2. Purge search logs older than 90 days for privacy compliance
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

  const logResult = await prisma.searchLog.deleteMany({
    where: {
      createdAt: { lt: ninetyDaysAgo },
    },
  });

  // eslint-disable-next-line no-console
  console.info(
    `✅ Purge completed: ${tokenResult.count} expired tokens and ${logResult.count} search logs deleted.`
  );

  return {
    expiredTokensPurged: tokenResult.count,
    oldSearchLogsPurged: logResult.count,
  };
}
