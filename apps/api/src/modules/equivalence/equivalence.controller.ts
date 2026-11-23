import { Request, Response } from 'express';
import { AlternativesQuery } from '@medifind/shared';
import { equivalenceService } from './equivalence.service.js';

export class EquivalenceController {
  async getAlternatives(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const query = req.query as unknown as AlternativesQuery;
    const result = await equivalenceService.getAlternatives(id, query);
    res.json(result);
  }
}

export const equivalenceController = new EquivalenceController();
