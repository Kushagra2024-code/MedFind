import { NextFunction, Request, Response } from 'express';
import { PharmacyVerificationDto } from '@medifind/shared';
import { adminService } from './admin.service.js';

export class AdminController {
  async getVerificationQueue(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const list = await adminService.getPendingPharmacies();
      res.json({ pharmacies: list, total: list.length });
    } catch (err) {
      next(err);
    }
  }

  async verifyPharmacy(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { pharmacyId } = req.params;
      const { verifyStatus, notes } = req.body as PharmacyVerificationDto;
      const adminId = req.user!.userId;

      const updated = await adminService.verifyPharmacy(
        pharmacyId,
        verifyStatus,
        adminId,
        notes,
        req.ip
      );

      res.json(updated);
    } catch (err) {
      next(err);
    }
  }

  async getAuditLogs(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;
      const logs = await adminService.getAuditLogs(limit);
      res.json({ logs, total: logs.length });
    } catch (err) {
      next(err);
    }
  }
}

export const adminController = new AdminController();
