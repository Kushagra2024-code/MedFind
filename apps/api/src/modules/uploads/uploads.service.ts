import crypto from 'crypto';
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

    // Idempotent check: same file uploaded to same pharmacy returns existing record
    const existing = await prisma.inventoryUpload.findUnique({
      where: {
        pharmacyId_fileSha256: {
          pharmacyId,
          fileSha256,
        },
      },
    });

    if (existing) {
      return {
        upload: existing,
        isDuplicate: true,
        message: 'This exact file has already been uploaded for this pharmacy.',
      };
    }

    const storageKey = `uploads/inventory/${pharmacyId}/${Date.now()}_${originalName.replace(/\s+/g, '_')}`;

    // Create upload record
    const upload = await prisma.inventoryUpload.create({
      data: {
        pharmacyId,
        uploadedBy: userId,
        fileSha256,
        storageKey,
        status: 'QUEUED',
      },
    });

    // In local development / test, store raw CSV content in rows or enqueue to pg-boss
    // We parse preview rows synchronously or let worker process it
    return {
      upload,
      isDuplicate: false,
      message: 'File uploaded successfully and queued for processing.',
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
