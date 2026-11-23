import crypto from 'crypto';
import { prisma } from '@medifind/db';
import { PriceSource } from '@medifind/shared';

export interface OfficialPriceItem {
  medicineId?: string;
  pmbjpDrugCode?: string;
  brandName?: string;
  priceKind: PriceSource;
  pricePaise: number;
  perPack?: string;
  effectiveFrom?: string;
}

export interface ImportOfficialPricesJobData {
  sourceCode: 'PMBJP_PRODUCTS' | 'NPPA_CEILING';
  sourceVersion: string;
  items: OfficialPriceItem[];
  importedByUserId?: string;
}

export async function importOfficialPricesHandler(job: {
  data: ImportOfficialPricesJobData;
}): Promise<{ batchId: string; importedCount: number }> {
  const { sourceCode, sourceVersion, items, importedByUserId } = job.data;

  const dataSource = await prisma.dataSource.findUnique({
    where: { code: sourceCode },
  });

  if (!dataSource) {
    throw new Error(`DataSource with code ${sourceCode} not found`);
  }

  const payloadHash = crypto
    .createHash('sha256')
    .update(JSON.stringify(items))
    .digest('hex');

  // Create import batch
  const batch = await prisma.importBatch.create({
    data: {
      sourceId: dataSource.id,
      sourceVersion,
      fileSha256: payloadHash,
      rowCount: items.length,
      importedBy: importedByUserId,
    },
  });

  let importedCount = 0;

  for (const item of items) {
    let resolvedMedId = item.medicineId;

    if (!resolvedMedId && item.pmbjpDrugCode) {
      const med = await prisma.medicine.findUnique({
        where: { pmbjpDrugCode: item.pmbjpDrugCode },
      });
      if (med) resolvedMedId = med.id;
    }

    if (!resolvedMedId && item.brandName) {
      const med = await prisma.medicine.findFirst({
        where: { brandName: { equals: item.brandName, mode: 'insensitive' } },
      });
      if (med) resolvedMedId = med.id;
    }

    if (resolvedMedId) {
      // Archive previous current prices for this medicine and price source
      await prisma.officialPrice.updateMany({
        where: {
          medicineId: resolvedMedId,
          priceKind: item.priceKind as any,
          isCurrent: true,
        },
        data: { isCurrent: false },
      });

      // Insert new official price row
      await prisma.officialPrice.create({
        data: {
          medicineId: resolvedMedId,
          priceKind: item.priceKind as any,
          pricePaise: item.pricePaise,
          perPack: item.perPack,
          effectiveFrom: item.effectiveFrom ? new Date(item.effectiveFrom) : null,
          batchId: batch.id,
          isCurrent: true,
        },
      });

      importedCount++;
    }
  }

  return { batchId: batch.id, importedCount };
}
