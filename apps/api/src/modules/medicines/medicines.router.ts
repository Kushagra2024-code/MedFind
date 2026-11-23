import { Router } from 'express';
import { SearchMedicineQuerySchema } from '@medifind/shared';
import { optionalAuthenticateJwt } from '../../middleware/auth.js';
import { validateQuery } from '../../middleware/validate.js';
import { medicinesController } from './medicines.controller.js';

export const medicinesRouter: Router = Router();

medicinesRouter.get(
  '/search',
  optionalAuthenticateJwt,
  validateQuery(SearchMedicineQuerySchema),
  medicinesController.search.bind(medicinesController)
);

medicinesRouter.get(
  '/:id',
  optionalAuthenticateJwt,
  medicinesController.getDetail.bind(medicinesController)
);
