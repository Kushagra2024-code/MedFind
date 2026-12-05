import { NextFunction, Request, Response } from 'express';
import { BasketOptimizeRequestDto } from '@medifind/shared';
import { basketService } from './basket.service.js';

export class BasketController {
  async optimize(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = req.body as BasketOptimizeRequestDto;
      const result = await basketService.optimizeBasket(dto);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }
}

export const basketController = new BasketController();
