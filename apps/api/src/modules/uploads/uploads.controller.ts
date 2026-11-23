import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler.js';
import { uploadsService } from './uploads.service.js';

export class UploadsController {
  async uploadInventoryCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { pharmacyId } = req.params;
      const file = req.file;

      if (!file) {
        throw new AppError('No CSV file uploaded', 400);
      }

      const userId = req.user!.userId;
      const result = await uploadsService.handleCsvUpload(
        pharmacyId,
        file.buffer,
        file.originalname,
        userId
      );

      res.status(202).json(result);
    } catch (err) {
      next(err);
    }
  }

  async getUploadStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { uploadId } = req.params;
      const upload = await uploadsService.getUploadStatus(uploadId, req.user!);
      res.json(upload);
    } catch (err) {
      next(err);
    }
  }
}

export const uploadsController = new UploadsController();
