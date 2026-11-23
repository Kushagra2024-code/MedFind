import { Router } from 'express';
import {
  NearbyPharmaciesQuerySchema,
  RegisterPharmacySchema,
  UpdateInventoryItemSchema,
  UserRole,
} from '@medifind/shared';
import {
  authenticateJwt,
  canEditInventory,
  canViewInventory,
  optionalAuthenticateJwt,
  requireRoles,
} from '../../middleware/auth.js';
import { validateBody, validateQuery } from '../../middleware/validate.js';
import { pharmaciesController } from './pharmacies.controller.js';

export const pharmaciesRouter: Router = Router();

pharmaciesRouter.post(
  '/register',
  authenticateJwt,
  requireRoles(UserRole.PHARMACY_OWNER, UserRole.ADMIN),
  validateBody(RegisterPharmacySchema),
  pharmaciesController.register.bind(pharmaciesController)
);

pharmaciesRouter.get(
  '/nearby',
  optionalAuthenticateJwt,
  validateQuery(NearbyPharmaciesQuerySchema),
  pharmaciesController.getNearby.bind(pharmaciesController)
);

pharmaciesRouter.get(
  '/:pharmacyId/inventory',
  authenticateJwt,
  canViewInventory,
  pharmaciesController.getInventory.bind(pharmaciesController)
);

pharmaciesRouter.put(
  '/:pharmacyId/inventory/:medicineId',
  authenticateJwt,
  canEditInventory,
  validateBody(UpdateInventoryItemSchema),
  pharmaciesController.updateInventoryItem.bind(pharmaciesController)
);
