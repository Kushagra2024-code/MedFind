import crypto from 'crypto';
import { parse } from 'csv-parse/sync';
import { prisma } from '@medifind/db';
import { JwtTokenPayload, UserRole } from '@medifind/shared';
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

    const storageKey = `uploads/inventory/${pharmacyId}/${Date.now()}_${originalName.replace(/\s+/g, '_')}`;
    const preview = await this.buildRowPreview(parsedRecords);

    const upload = await prisma.inventoryUpload.create({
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
      await prisma.inventoryUploadRow.createMany({
        data: preview.rows.map((r, idx) => ({
          uploadId: upload.id,
          rowNo: r.rowNumber,
          raw: parsedRecords[idx] || {},
          state: r.status,
          medicineId: (r.matchedMedicine?.id as string | undefined) ?? null,
          errorCodes: r.rejectionReason ? [r.rejectionReason] : [],
        })),
      });
    }

    return {
      upload,
      uploadId: upload.id,
      ...preview,
      isDuplicate: false,
      message: 'File parsed and processed against the MediFind catalog.',
    };
  }

  private async buildRowPreview(records: Record<string, string>[]) {
    let matchedCount = 0;
    let ambiguousCount = 0;
    let rejectedCount = 0;

    const rows = [] as Array<{
      rowNumber: number;
      rawText: string;
      parsedName: string;
      parsedStrength?: string;
      parsedPrice?: number;
      status: 'MATCHED' | 'AMBIGUOUS' | 'REJECTED';
      matchedMedicine?: Record<string, unknown>;
      candidates?: Record<string, unknown>[];
      rejectionReason?: string;
    }>;

    for (let i = 0; i < Math.min(records.length, 200); i++) {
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
        matchedCount++;
        rows.push({
          rowNumber,
          rawText,
          parsedName: name,
          parsedStrength: strength || undefined,
          parsedPrice,
          status: 'MATCHED',
          matchedMedicine: mapMed(exact || matches[0]),
        });
      } else if (matches.length > 1) {
        ambiguousCount++;
        rows.push({
          rowNumber,
          rawText,
          parsedName: name,
          parsedStrength: strength || undefined,
          parsedPrice,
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
          status: 'REJECTED',
          rejectionReason: `No verified medicine found matching "${name}"`,
        });
      }
    }

    return {
      totalRows: rows.length,
      matchedCount,
      ambiguousCount,
      rejectedCount,
      rows,
    };
  }

  async getUploadStatus(uploadId: string, user: JwtTokenPayload) {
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
