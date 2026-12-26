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
      const rawLimit = req.query.limit !== undefined ? Number(req.query.limit) : 50;
      const limit = Number.isFinite(rawLimit)
        ? Math.min(Math.max(Math.trunc(rawLimit), 1), 200)
        : 50;
      const logs = await adminService.getAuditLogs(limit);
      res.json({ logs, total: logs.length });
    } catch (err) {
      next(err);
    }
  }
}

export const adminController = new AdminController();
