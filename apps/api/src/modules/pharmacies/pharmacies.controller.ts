import { NextFunction, Request, Response } from 'express';
import {
  NearbyPharmaciesQuery,
  RegisterPharmacyDto,
  UpdateInventoryItemDto,
  UserRole,
} from '@medifind/shared';
import { pharmaciesService } from './pharmacies.service.js';

export class PharmaciesController {
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = req.body as RegisterPharmacyDto;
      const userId = req.user!.userId;
      const pharmacy = await pharmaciesService.registerPharmacy(dto, userId, req.ip);
      res.status(201).json(pharmacy);
    } catch (err) {
      next(err);
    }
  }

  async getNearby(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as unknown as NearbyPharmaciesQuery;
      const items = await pharmaciesService.getNearby(query);
      res.json({ items, total: items.length });
    } catch (err) {
      next(err);
    }
  }

  async getInventory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { pharmacyId } = req.params;
      const items = await pharmaciesService.getInventory(pharmacyId);
      res.json({ items, total: items.length });
    } catch (err) {
      next(err);
    }
  }

  async updateInventoryItem(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { pharmacyId, medicineId } = req.params;
      const dto = req.body as UpdateInventoryItemDto;
      const userId = req.user!.userId;
      const userRole = req.user!.role as UserRole;

      const item = await pharmaciesService.updateInventoryItem(
        pharmacyId,
        medicineId,
        dto,
        userId,
        userRole,
        req.ip
      );

      res.json(item);
    } catch (err) {
      next(err);
    }
  }
}

export const pharmaciesController = new PharmaciesController();
