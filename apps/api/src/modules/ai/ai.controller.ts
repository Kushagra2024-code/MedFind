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
  language: z.enum(['en', 'hi']).default('en'),
});

const extractPrescriptionSchema = z.object({
  imageBase64: z.string().min(20).max(6 * 1024 * 1024),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']).default('image/jpeg'),
  documentKind: z.enum(['STRIP', 'PRESCRIPTION']).default('STRIP'),
});

const intentRequestSchema = z.object({
  query: z.string().trim().min(1).max(500),
});

const chatRequestSchema = z.object({
  message: z.string().trim().min(1).max(500),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(500),
      })
    )
    .max(10)
    .optional(),
  context: z
    .object({
      lat: z.number().min(-90).max(90).optional(),
      lng: z.number().min(-180).max(180).optional(),
      language: z.enum(['en', 'hi']).optional(),
    })
    .optional(),
});

export class AiController {
  async getIntent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = intentRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Query string (1-500 chars) is required in request body.' });
        return;
      }
      const result = await aiService.getIntent(parsed.data.query);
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

  async extractPrescription(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = extractPrescriptionSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Invalid image extraction request',
          issues: parsed.error.errors.map((e) => ({
            path: e.path.join('.'),
            message: e.message,
          })),
        });
        return;
      }
      const result = await aiService.extractPrescription(parsed.data);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async chat(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = chatRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Message string is required in request body.' });
        return;
      }
      const response = await aiService.chat(
        parsed.data.message,
        parsed.data.history || [],
        parsed.data.context
      );
      res.json(response);
    } catch (err) {
      next(err);
    }
  }
}

export const aiController = new AiController();
