import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { aiService } from './ai.service.js';

const explainRequestSchema = z.object({
  referenceName: z.string().min(1),
  candidateName: z.string().min(1),
  tier: z.enum(['A', 'B']).default('A'),
  reasons: z.array(z.string()).default([]),
  ingredients: z
    .array(
      z.object({
        name: z.string().min(1),
        strength: z.union([z.string(), z.number()]).transform(String),
        unit: z.string().default('mg'),
      })
    )
    .default([]),
  referencePricePaise: z.number().nullable().optional(),
  candidatePricePaise: z.number().nullable().optional(),
  savingsPaise: z.number().nullable().optional(),
  savingsPercentage: z.number().nullable().optional(),
  isGeneric: z.boolean().optional(),
});

export class AiController {
  async getIntent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { query } = req.body;
      if (!query || typeof query !== 'string') {
        res.status(400).json({ error: 'Query string is required in request body.' });
        return;
      }
      const result = await aiService.getIntent(query);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async getExplanation(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = explainRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Invalid explanation parameters',
          issues: parsed.error.errors.map((e) => ({
            path: e.path.join('.'),
            message: e.message,
          })),
        });
        return;
      }
      const explanation = await aiService.getExplanation(parsed.data);
      res.json({ explanation });
    } catch (err) {
      next(err);
    }
  }

  async chat(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { message, history } = req.body;
      if (!message || typeof message !== 'string') {
        res.status(400).json({ error: 'Message string is required in request body.' });
        return;
      }
      const response = await aiService.chat(message, history);
      res.json(response);
    } catch (err) {
      next(err);
    }
  }
}

export const aiController = new AiController();
