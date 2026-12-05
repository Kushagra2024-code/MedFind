import { Router } from 'express';
import { BasketOptimizeRequestSchema } from '@medifind/shared';
import { optionalAuthenticateJwt } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { basketController } from './basket.controller.js';

export const basketRouter: Router = Router();

basketRouter.post(
  '/optimize',
  optionalAuthenticateJwt,
  validateBody(BasketOptimizeRequestSchema),
  basketController.optimize.bind(basketController)
);
