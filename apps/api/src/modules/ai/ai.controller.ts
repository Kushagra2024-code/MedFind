import { Request, Response, NextFunction } from 'express';
import { aiService } from './ai.service.js';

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
      const params = req.body;
      if (!params || !params.referenceName || !params.candidateName) {
        res.status(400).json({ error: 'referenceName and candidateName are required.' });
        return;
      }
      const explanation = await aiService.getExplanation(params);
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
