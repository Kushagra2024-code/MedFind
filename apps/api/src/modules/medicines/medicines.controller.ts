import { Request, Response } from 'express';
import { SearchMedicineQuery } from '@medifind/shared';
import { medicinesService } from './medicines.service.js';

export class MedicinesController {
  async search(req: Request, res: Response): Promise<void> {
    const query = req.query as unknown as SearchMedicineQuery;
    const result = await medicinesService.search(query, req.user?.userId);
    res.json(result);
  }

  async getDetail(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const medicine = await medicinesService.getDetail(id);
    res.json(medicine);
  }
}

export const medicinesController = new MedicinesController();
