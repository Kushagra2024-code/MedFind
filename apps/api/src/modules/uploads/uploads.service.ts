import crypto from 'crypto';
import path from 'path';
import { parse } from 'csv-parse/sync';
import { prisma } from '@medifind/db';
import { JwtTokenPayload, StockStatus, UpdateSource, UserRole } from '@medifind/shared';
import { AppError } from '../../middleware/errorHandler.js';

export class UploadsService {
  async handleCsvUpload(
    pharmacyId: string,
    fileBuffer: Buffer,
    originalName: string,
    userId: string
  ) {
    const fileSha256 = crypto.createHash('sha256').update(fileBuffer).digest('hex');

    // Idempotent check: same file uploaded to same pharmacy returns existing record + parsed preview
    const existing = await prisma.inventoryUpload.findUnique({
      where: {
        pharmacyId_fileSha256: {
          pharmacyId,
          fileSha256,
        },
      },
    });

    const csvText = fileBuffer.toString('utf-8');
    let parsedRecords: Record<string, string>[] = [];
    try {
      parsedRecords = parse(csvText, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      }) as Record<string, string>[];
    } catch {
      throw new AppError('Invalid CSV format. Please check headers and commas.', 400);
    }

    if (existing) {
      const preview = await this.buildRowPreview(parsedRecords);
      return {
        upload: existing,
        uploadId: existing.id,
        ...preview,
        isDuplicate: true,
        message: 'This exact file has already been uploaded for this pharmacy.',
      };
    }

    const safeFileName = path.basename(originalName).replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageKey = `uploads/inventory/${pharmacyId}/${Date.now()}_${safeFileName}`;
    const preview = await this.buildRowPreview(parsedRecords);

    const upload = await prisma.$transaction(async (tx) => {
      const createdUpload = await tx.inventoryUpload.create({
        data: {
          pharmacyId,
          uploadedBy: userId,
          fileSha256,
          storageKey,
          status: preview.ambiguousCount > 0 ? 'NEEDS_REVIEW' : 'COMMITTED',
          totalRows: preview.totalRows,
          matchedRows: preview.matchedCount,
          ambiguousRows: preview.ambiguousCount,
          rejectedRows: preview.rejectedCount,
        },
      });

      if (preview.rows.length > 0) {
        await tx.inventoryUploadRow.createMany({
          data: preview.rows.map((r, idx) => ({
            uploadId: createdUpload.id,
            rowNo: r.rowNumber,
            raw: parsedRecords[idx] || {},
            state: r.status,
            medicineId: (r.matchedMedicine?.id as string | undefined) ?? null,
            errorCodes: r.rejectionReason ? [r.rejectionReason] : [],
          })),
        });
      }

      // Commit matched inventory rows atomically to inventory_items
      const now = new Date();
      for (const row of preview.rows) {
        if (row.status === 'MATCHED' && row.matchedMedicine?.id && row.parsedPrice) {
          const medicineId = row.matchedMedicine.id as string;
          await tx.inventoryItem.upsert({
            where: {
              pharmacyId_medicineId: {
                pharmacyId,
                medicineId,
              },
            },
            update: {
              status: row.parsedStockStatus as any,
              quantity: row.parsedQuantity ?? null,
              pricePaise: row.parsedPrice,
              lastConfirmedAt: now,
              updatedBy: userId,
              updateSource: UpdateSource.CSV as any,
            },
            create: {
              pharmacyId,
              medicineId,
              status: row.parsedStockStatus as any,
              quantity: row.parsedQuantity ?? null,
              pricePaise: row.parsedPrice,
              lastConfirmedAt: now,
              updatedBy: userId,
              updateSource: UpdateSource.CSV as any,
            },
          });
        }
      }

      return createdUpload;
    }, { timeout: 30000 });

    return {
      upload,
      uploadId: upload.id,
      ...preview,
      isDuplicate: false,
      message:
        preview.matchedCount > 0
          ? `Committed ${preview.matchedCount} matched items to live pharmacy inventory.`
          : 'File parsed and processed against the MediFind catalog.',
    };
  }

  private async buildRowPreview(records: Record<string, string>[]) {
    let matchedCount = 0;
    let ambiguousCount = 0;
    let rejectedCount = 0;

    const maxRows = 2000;
    const rows = [] as Array<{
      rowNumber: number;
      rawText: string;
      parsedName: string;
      parsedStrength?: string;
      parsedPrice?: number;
      parsedStockStatus: StockStatus;
      parsedQuantity?: number;
      status: 'MATCHED' | 'AMBIGUOUS' | 'REJECTED';
      matchedMedicine?: Record<string, unknown>;
      candidates?: Record<string, unknown>[];
      rejectionReason?: string;
    }>;

    for (let i = 0; i < Math.min(records.length, maxRows); i++) {
      const raw = records[i];
      const rowNumber = i + 1;
      const name = (
        raw.DrugName ||
        raw.brand_name ||
        raw.Brand ||
        raw.MedicineName ||
        raw.ItemName ||
        raw.name ||
        ''
      ).trim();
      const strength = (raw.Strength || raw.strength || '').trim();
      const priceStr = (
        raw.SellingPriceRupees ||
        raw.selling_price ||
        raw.Price ||
        raw.Rate ||
        raw.price ||
        ''
      ).trim();
      const stockRaw = (raw.InStock || raw.in_stock || raw.StockStatus || raw.stock_status || 'true')
        .trim()
        .toUpperCase();
      const parsedStockStatus: StockStatus =
        stockRaw === 'FALSE' || stockRaw === '0' || stockRaw === 'NO' || stockRaw === 'OUT'
          ? StockStatus.OUT
          : stockRaw === 'LOW'
            ? StockStatus.LOW
            : StockStatus.IN_STOCK;
      const qtyRaw = (raw.Quantity || raw.quantity || raw.Qty || '').trim();
      const qtyParsed = qtyRaw ? parseInt(qtyRaw, 10) : NaN;
      const parsedQuantity = Number.isFinite(qtyParsed) && qtyParsed >= 0 ? qtyParsed : undefined;

      const rawText = Object.values(raw).join(', ');
      const priceRupees = priceStr ? parseFloat(priceStr) : NaN;
      const parsedPrice = !isNaN(priceRupees) && priceRupees > 0 ? Math.round(priceRupees * 100) : undefined;

      if (!name) {
        rejectedCount++;
        rows.push({
          rowNumber,
          rawText,
          parsedName: '(Missing Drug Name)',
          parsedStrength: strength || undefined,
          parsedPrice,
          parsedStockStatus,
          parsedQuantity,
          status: 'REJECTED',
          rejectionReason: 'Missing medicine name column (DrugName / brand_name)',
        });
        continue;
      }

      if (!parsedPrice) {
        rejectedCount++;
        rows.push({
          rowNumber,
          rawText,
          parsedName: name,
          parsedStrength: strength || undefined,
          parsedStockStatus,
          parsedQuantity,
          status: 'REJECTED',
          rejectionReason: 'Missing or invalid positive price value',
        });
        continue;
      }

      const matches = await prisma.medicine.findMany({
        where: {
          deletedAt: null,
          brandName: { contains: name, mode: 'insensitive' },
        },
        include: {
          dosageForm: true,
          manufacturer: true,
          compositions: { include: { ingredient: true } },
        },
        take: 4,
      });

      const exact = matches.find(
        (m) => m.brandName.toLowerCase() === name.toLowerCase()
      );

      const mapMed = (m: (typeof matches)[number]) => ({
        id: m.id,
        name: m.brandName,
        brandName: m.brandName,
        genericName: m.compositions
          .map((c) => `${c.ingredient.innName} ${c.strengthValue}${c.strengthUnit}`)
          .join(' + '),
        manufacturer: m.manufacturer?.name || 'Generic Manufacturer',
        dosageForm: m.dosageForm.name,
        strength: m.compositions.map((c) => `${c.strengthValue}${c.strengthUnit}`).join('+'),
        route: m.route,
        releaseProfile: m.releaseProfile,
        isGeneric: m.isGeneric,
        isPmbjp: Boolean(m.pmbjpDrugCode),
        mrpPaise: m.mrpPaise ?? parsedPrice,
        compositionSummary: m.compositions
          .map((c) => `${c.ingredient.innName} (${c.strengthValue}${c.strengthUnit})`)
          .join(' + '),
        ingredients: [],
      });

      if (exact || matches.length === 1) {
        const chosen = exact || matches[0];
        if (chosen.mrpPaise && parsedPrice > chosen.mrpPaise) {
          rejectedCount++;
          rows.push({
            rowNumber,
            rawText,
            parsedName: name,
            parsedStrength: strength || undefined,
            parsedPrice,
            parsedStockStatus,
            parsedQuantity,
            status: 'REJECTED',
            rejectionReason: `Selling price (₹${(parsedPrice / 100).toFixed(2)}) exceeds official MRP (₹${(chosen.mrpPaise / 100).toFixed(2)})`,
          });
          continue;
        }

        matchedCount++;
        rows.push({
          rowNumber,
          rawText,
          parsedName: name,
          parsedStrength: strength || undefined,
          parsedPrice,
          parsedStockStatus,
          parsedQuantity,
          status: 'MATCHED',
          matchedMedicine: mapMed(chosen),
        });
      } else if (matches.length > 1) {
        ambiguousCount++;
        rows.push({
          rowNumber,
          rawText,
          parsedName: name,
          parsedStrength: strength || undefined,
          parsedPrice,
          parsedStockStatus,
          parsedQuantity,
          status: 'AMBIGUOUS',
          candidates: matches.map(mapMed),
        });
      } else {
        rejectedCount++;
        rows.push({
          rowNumber,
          rawText,
          parsedName: name,
          parsedStrength: strength || undefined,
          parsedPrice,
          parsedStockStatus,
          parsedQuantity,
          status: 'REJECTED',
          rejectionReason: `No verified medicine found matching "${name}"`,
        });
      }
    }

    return {
      totalRows: rows.length,
      truncated: records.length > maxRows,
      matchedCount,
      ambiguousCount,
      rejectedCount,
      rows,
    };
  }

  async getUploadStatus(uploadId: string, user: JwtTokenPayload) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uploadId)) {
      throw new AppError('Invalid uploadId format', 400);
    }

    const upload = await prisma.inventoryUpload.findUnique({
      where: { id: uploadId },
      include: {
        rows: {
          take: 50,
        },
      },
    });

    if (!upload) {
      throw new AppError('Upload not found', 404);
    }

    // Access control: User must be ADMIN, the uploader, or an active member of the pharmacy
    if (user.role !== UserRole.ADMIN && upload.uploadedBy !== user.userId) {
      const membership = await prisma.pharmacyMember.findFirst({
        where: {
          pharmacyId: upload.pharmacyId,
          userId: user.userId,
        },
      });

      if (!membership) {
        throw new AppError('Forbidden: you do not have permission to view this upload', 403);
      }
    }

    return upload;
  }
}

export const uploadsService = new UploadsService();
