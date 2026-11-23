import { Router } from 'express';
import { schemesController } from './schemes.controller.js';

export const schemesRouter: Router = Router();

schemesRouter.get('/', schemesController.list.bind(schemesController));
schemesRouter.get('/:code', schemesController.getByCode.bind(schemesController));
