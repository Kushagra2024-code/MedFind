import { Request, Response } from 'express';
import { pricesService } from './prices.service.js';

export class PricesController {
  async getComparison(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const result = await pricesService.getPriceComparison(id);
    res.json(result);
  }
}

export const pricesController = new PricesController();
