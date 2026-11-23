import { Router } from 'express';
import { AlternativesQuerySchema } from '@medifind/shared';
import { optionalAuthenticateJwt } from '../../middleware/auth.js';
import { validateQuery } from '../../middleware/validate.js';
import { equivalenceController } from './equivalence.controller.js';

export const equivalenceRouter: Router = Router();

equivalenceRouter.get(
  '/:id/alternatives',
  optionalAuthenticateJwt,
  validateQuery(AlternativesQuerySchema),
  equivalenceController.getAlternatives.bind(equivalenceController)
);
