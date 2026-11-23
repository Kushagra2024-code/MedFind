import { Router } from 'express';
import { optionalAuthenticateJwt } from '../../middleware/auth.js';
import { pricesController } from './prices.controller.js';

export const pricesRouter: Router = Router();

pricesRouter.get(
  '/:id',
  optionalAuthenticateJwt,
  pricesController.getComparison.bind(pricesController)
);
