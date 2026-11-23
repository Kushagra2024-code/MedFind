import { Router } from 'express';
import multer from 'multer';
import { authenticateJwt, canEditInventory } from '../../middleware/auth.js';
import { uploadsController } from './uploads.controller.js';

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max per blueprint §5.11
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are accepted'));
    }
  },
});

export const uploadsRouter: Router = Router();

uploadsRouter.post(
  '/:pharmacyId/csv',
  authenticateJwt,
  canEditInventory,
  uploadMiddleware.single('file'),
  uploadsController.uploadInventoryCsv.bind(uploadsController)
);

uploadsRouter.get(
  '/:uploadId/status',
  authenticateJwt,
  uploadsController.getUploadStatus.bind(uploadsController)
);
