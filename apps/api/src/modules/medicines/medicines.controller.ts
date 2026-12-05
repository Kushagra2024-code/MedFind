import { NextFunction, Request, Response } from 'express';
import { SearchMedicineQuery } from '@medifind/shared';
import { medicinesService } from './medicines.service.js';

export class MedicinesController {
  async search(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as unknown as SearchMedicineQuery;
      const result = await medicinesService.search(query, req.user?.userId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async getDetail(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const medicine = await medicinesService.getDetail(id);
      res.json(medicine);
    } catch (err) {
      next(err);
    }
  }
}

export const medicinesController = new MedicinesController();
