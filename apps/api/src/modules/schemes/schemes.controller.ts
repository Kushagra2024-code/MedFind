import { NextFunction, Request, Response } from 'express';
import { schemesService } from './schemes.service.js';

export class SchemesController {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { state } = req.query;
      const schemes = await schemesService.listSchemes(state as string | undefined);
      res.json({ schemes, total: schemes.length });
    } catch (err) {
      next(err);
    }
  }

  async getByCode(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { code } = req.params;
      const scheme = await schemesService.getSchemeByCode(code);
      res.json(scheme);
    } catch (err) {
      next(err);
    }
  }
}

export const schemesController = new SchemesController();
