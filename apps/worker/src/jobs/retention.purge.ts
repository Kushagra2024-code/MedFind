import { prisma } from '@medifind/db';

export async function retentionPurgeHandler(): Promise<{
  expiredTokensPurged: number;
  oldSearchLogsPurged: number;
  expiredReservationsPurged: number;
  expiredRequestsPurged: number;
}> {
  // eslint-disable-next-line no-console
  console.info('🧹 Running daily retention purge job...');

  const now = new Date();
  const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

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

  // 3. Purge expired 3-hour medicine hold reservations (> 24h after hold expiry) to drop citizen PII
  const reservationResult = await prisma.medicineReservation.deleteMany({
    where: {
      holdUntil: { lt: twentyFourHoursAgo },
    },
  });

  // 4. Purge expired missing-medicine community broadcasts (> 24h after expiry)
  const requestResult = await prisma.medicineRequest.deleteMany({
    where: {
      expiresAt: { lt: twentyFourHoursAgo },
    },
  });

  // eslint-disable-next-line no-console
  console.info(
    `✅ Purge completed: ${tokenResult.count} expired tokens, ${logResult.count} search logs, ${reservationResult.count} expired reservations, and ${requestResult.count} expired requests deleted.`
  );

  return {
    expiredTokensPurged: tokenResult.count,
    oldSearchLogsPurged: logResult.count,
    expiredReservationsPurged: reservationResult.count,
    expiredRequestsPurged: requestResult.count,
  };
}
