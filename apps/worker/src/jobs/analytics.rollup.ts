import { prisma } from '@medifind/db';

export interface RollupSummary {
  periodStart: string;
  totalSearches: number;
  unfoundSearches: number;
  topSearchedTerms: { term: string; count: number }[];
}

export async function analyticsRollupHandler(): Promise<RollupSummary> {
  // eslint-disable-next-line no-console
  console.info('📊 Running hourly search analytics rollup...');

  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

  const logs = await prisma.searchLog.findMany({
    where: {
      createdAt: { gte: oneHourAgo },
    },
    select: {
      qNorm: true,
      resultCount: true,
    },
  });

  const totalSearches = logs.length;
  let unfoundSearches = 0;
  const termCounts = new Map<string, number>();

  for (const log of logs) {
    if (log.resultCount === 0) {
      unfoundSearches++;
    }
    const current = termCounts.get(log.qNorm) || 0;
    termCounts.set(log.qNorm, current + 1);
  }

  const sortedTerms = Array.from(termCounts.entries())
    .map(([term, count]) => ({ term, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const summary: RollupSummary = {
    periodStart: oneHourAgo.toISOString(),
    totalSearches,
    unfoundSearches,
    topSearchedTerms: sortedTerms,
  };

  await prisma.auditLog.create({
    data: {
      action: 'ANALYTICS_HOURLY_ROLLUP',
      entity: 'analytics',
      entityId: summary.periodStart,
      after: summary as any,
    },
  });

  // eslint-disable-next-line no-console
  console.info(`✅ Hourly rollup finished: ${totalSearches} queries analyzed, ${unfoundSearches} unfound.`);

  return summary;
}
