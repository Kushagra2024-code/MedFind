import { Request, Response } from 'express';
import { schemesService } from './schemes.service.js';

export class SchemesController {
  async list(req: Request, res: Response): Promise<void> {
    const { state } = req.query;
    const schemes = await schemesService.listSchemes(state as string | undefined);
    res.json({ schemes, total: schemes.length });
  }

  async getByCode(req: Request, res: Response): Promise<void> {
    const { code } = req.params;
    const scheme = await schemesService.getSchemeByCode(code);
    res.json(scheme);
  }
}

export const schemesController = new SchemesController();
