import { prisma } from '@medifind/db';
import { PriceSource, VerifyStatus } from '@medifind/shared';
import { AppError } from '../../middleware/errorHandler.js';

export interface PricePoint {
  source: PriceSource | 'STORE_REPORTED';
  sourceName: string;
  pricePaise: number;
  perPack: string | null;
  lastVerifiedAt: string;
  provenanceBatch?: string | null;
}

export interface PriceComparisonResult {
  medicineId: string;
  brandName: string;
  isGeneric: boolean;
  prices: PricePoint[];
  savingsAgainstMrpPaise?: number | null;
  savingsPercentage?: number | null;
}

export class PricesService {
  async getPriceComparison(medicineId: string): Promise<PriceComparisonResult> {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(medicineId)) {
      throw new AppError('Medicine not found', 404);
    }

    const med = await prisma.medicine.findUnique({
      where: { id: medicineId, deletedAt: null },
      include: {
        officialPrices: {
          where: { isCurrent: true },
          include: {
            batch: {
              include: { dataSource: true },
            },
          },
        },
      },
    });

    if (!med) {
      throw new AppError('Medicine not found', 404);
    }

    const pricePoints: PricePoint[] = [];

    // 1. Published MRP
    if (med.mrpPaise) {
      pricePoints.push({
        source: PriceSource.MRP_PUBLISHED,
        sourceName: 'Published Maximum Retail Price (MRP)',
        pricePaise: med.mrpPaise,
        perPack: med.packSize ? `${med.packSize} ${med.packUnit || 'units'}` : null,
        lastVerifiedAt: med.updatedAt.toISOString(),
      });
    }

    // 2. Official Prices (NPPA Ceiling / PMBJP Catalogue)
    for (const op of med.officialPrices) {
      pricePoints.push({
        source: op.priceKind,
        sourceName: op.batch.dataSource.name,
        pricePaise: op.pricePaise,
        perPack: op.perPack,
        lastVerifiedAt: op.batch.importedAt.toISOString(),
        provenanceBatch: op.batch.sourceVersion,
      });
    }

    // 3. Store Reported Prices (VERIFIED active pharmacies only)
    const storeInventories = await prisma.inventoryItem.findMany({
      where: {
        medicineId,
        status: { in: ['IN_STOCK', 'LOW'] },
        pricePaise: { not: null },
        pharmacy: {
          verifyStatus: VerifyStatus.VERIFIED,
          deletedAt: null,
        },
      },
      orderBy: { pricePaise: 'asc' },
    });

    if (storeInventories.length > 0 && storeInventories[0].pricePaise) {
      pricePoints.push({
        source: 'STORE_REPORTED',
        sourceName: `Verified Store Price (Lowest of ${storeInventories.length} stores)`,
        pricePaise: storeInventories[0].pricePaise,
        perPack: med.packSize ? `${med.packSize} ${med.packUnit || 'units'}` : null,
        lastVerifiedAt: storeInventories[0].lastConfirmedAt.toISOString(),
      });
    }

    // Calculate maximum available savings
    let savingsAgainstMrpPaise: number | null = null;
    let savingsPercentage: number | null = null;

    if (med.mrpPaise) {
      const nonMrpPrices = pricePoints
        .filter((p) => p.source !== PriceSource.MRP_PUBLISHED)
        .map((p) => p.pricePaise);

      if (nonMrpPrices.length > 0) {
        const lowest = Math.min(...nonMrpPrices);
        if (med.mrpPaise > lowest) {
          savingsAgainstMrpPaise = med.mrpPaise - lowest;
          savingsPercentage = Math.round((savingsAgainstMrpPaise / med.mrpPaise) * 100);
        }
      }
    }

    return {
      medicineId: med.id,
      brandName: med.brandName,
      isGeneric: med.isGeneric,
      prices: pricePoints,
      savingsAgainstMrpPaise,
      savingsPercentage,
    };
  }
}

export const pricesService = new PricesService();
