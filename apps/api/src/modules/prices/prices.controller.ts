import { NextFunction, Request, Response } from 'express';
import { pricesService } from './prices.service.js';

export class PricesController {
  async getComparison(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const result = await pricesService.getPriceComparison(id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }
}

export const pricesController = new PricesController();
