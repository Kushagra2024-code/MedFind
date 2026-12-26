import { parse } from 'csv-parse/sync';
import { prisma } from '@medifind/db';
import { StockStatus } from '@medifind/shared';

export interface ProcessUploadJobData {
  uploadId: string;
  csvContent: string;
}

export async function processUploadHandler(job: { data: ProcessUploadJobData }): Promise<void> {
  const { uploadId, csvContent } = job.data;

  const upload = await prisma.inventoryUpload.findUnique({
    where: { id: uploadId },
  });

  if (!upload) {
    throw new Error(`InventoryUpload with ID ${uploadId} not found`);
  }

  await prisma.inventoryUpload.update({
    where: { id: uploadId },
    data: { status: 'PROCESSING' },
  });

  try {
    const records = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    }) as Record<string, string>[];

    let matchedCount = 0;
    let ambiguousCount = 0;
    let rejectedCount = 0;

    for (let i = 0; i < records.length; i++) {
      const rowNo = i + 1;
      const raw = records[i];
      const sku = raw.sku || raw.SKU || raw.ItemCode;
      const brand = raw.brand_name || raw.Brand || raw.MedicineName || raw.ItemName;
      const priceStr = raw.selling_price || raw.Price || raw.Rate || raw.price;
      const qtyStr = raw.quantity || raw.Qty || raw.Stock || '0';

      const errorCodes: string[] = [];

      if (!brand) {
        errorCodes.push('MISSING_BRAND_NAME');
      }

      const pricePaise = priceStr ? Math.round(parseFloat(priceStr) * 100) : null;
      if (!pricePaise || pricePaise <= 0 || isNaN(pricePaise)) {
        errorCodes.push('INVALID_PRICE');
      }

      const qty = parseInt(qtyStr, 10);
      if (isNaN(qty) || qty < 0) {
        errorCodes.push('INVALID_QUANTITY');
      }

      if (errorCodes.length > 0) {
        rejectedCount++;
        await prisma.inventoryUploadRow.create({
          data: {
            uploadId,
            rowNo,
            raw,
            state: 'REJECTED',
            errorCodes,
          },
        });
        continue;
      }

      // Step 1: Check remembered SKU map
      let matchedMedicineId: string | null = null;
      let matchMethod: any = null;

      if (sku) {
        const mapped = await prisma.pharmacySkuMap.findUnique({
          where: {
            pharmacyId_externalSku: {
              pharmacyId: upload.pharmacyId,
              externalSku: sku,
            },
          },
        });
        if (mapped) {
          matchedMedicineId = mapped.medicineId;
          matchMethod = 'SKU_MAP';
        }
      }

      // Step 2: Exact match on brand name
      if (!matchedMedicineId && brand) {
        const exact = await prisma.medicine.findFirst({
          where: {
            brandName: { equals: brand, mode: 'insensitive' },
            deletedAt: null,
          },
        });
        if (exact) {
          matchedMedicineId = exact.id;
          matchMethod = 'EXACT';
        }
      }

      // Step 3: Fuzzy match
      if (!matchedMedicineId && brand) {
        const fuzzyRows = await prisma.$queryRaw<Array<{ id: string; sim: number }>>`
          SELECT id, similarity(lower(brand_name), lower(${brand})) AS sim
          FROM medicines
          WHERE deleted_at IS NULL AND lower(brand_name) % lower(${brand})
          ORDER BY sim DESC
          LIMIT 1;
        `;
        if (fuzzyRows.length > 0 && fuzzyRows[0].sim >= 0.5) {
          matchedMedicineId = fuzzyRows[0].id;
          matchMethod = 'FUZZY';
        }
      }

      if (matchedMedicineId) {
        const matchedMed = await prisma.medicine.findUnique({
          where: { id: matchedMedicineId },
          select: { mrpPaise: true },
        });

        if (matchedMed?.mrpPaise && pricePaise && pricePaise > matchedMed.mrpPaise) {
          rejectedCount++;
          await prisma.inventoryUploadRow.create({
            data: {
              uploadId,
              rowNo,
              raw,
              medicineId: matchedMedicineId,
              matchMethod,
              state: 'REJECTED',
              errorCodes: ['EXCEEDS_MRP_CEILING'],
            },
          });
          continue;
        }

        matchedCount++;
        await prisma.inventoryUploadRow.create({
          data: {
            uploadId,
            rowNo,
            raw,
            medicineId: matchedMedicineId,
            matchMethod,
            state: 'MATCHED',
          },
        });

        // Upsert into inventory_items
        const stockStatus = qty > 0 ? StockStatus.IN_STOCK : StockStatus.OUT;
        await prisma.inventoryItem.upsert({
          where: {
            pharmacyId_medicineId: {
              pharmacyId: upload.pharmacyId,
              medicineId: matchedMedicineId,
            },
          },
          update: {
            status: stockStatus as any,
            quantity: qty,
            pricePaise,
            lastConfirmedAt: new Date(),
            updateSource: 'CSV',
          },
          create: {
            pharmacyId: upload.pharmacyId,
            medicineId: matchedMedicineId,
            status: stockStatus as any,
            quantity: qty,
            pricePaise,
            lastConfirmedAt: new Date(),
            updateSource: 'CSV',
          },
        });

        // Remember SKU mapping for future uploads
        if (sku) {
          await prisma.pharmacySkuMap.upsert({
            where: {
              pharmacyId_externalSku: {
                pharmacyId: upload.pharmacyId,
                externalSku: sku,
              },
            },
            update: { medicineId: matchedMedicineId },
            create: {
              pharmacyId: upload.pharmacyId,
              externalSku: sku,
              medicineId: matchedMedicineId,
            },
          });
        }
      } else {
        ambiguousCount++;
        await prisma.inventoryUploadRow.create({
          data: {
            uploadId,
            rowNo,
            raw,
            state: 'AMBIGUOUS',
            errorCodes: ['NO_CATALOGUE_MATCH'],
          },
        });
      }
    }

    const finalStatus = ambiguousCount > 0 ? 'NEEDS_REVIEW' : 'COMMITTED';
    await prisma.inventoryUpload.update({
      where: { id: uploadId },
      data: {
        status: finalStatus,
        totalRows: records.length,
        matchedRows: matchedCount,
        ambiguousRows: ambiguousCount,
        rejectedRows: rejectedCount,
        committedAt: finalStatus === 'COMMITTED' ? new Date() : null,
      },
    });
  } catch (err: any) {
    await prisma.inventoryUpload.update({
      where: { id: uploadId },
      data: { status: 'FAILED' },
    });
    throw err;
  }
}
