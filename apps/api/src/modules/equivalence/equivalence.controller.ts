import { NextFunction, Request, Response } from 'express';
import { AlternativesQuery } from '@medifind/shared';
import { equivalenceService } from './equivalence.service.js';

export class EquivalenceController {
  async getAlternatives(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const query = req.query as unknown as AlternativesQuery;
      const result = await equivalenceService.getAlternatives(id, query);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }
}

export const equivalenceController = new EquivalenceController();
