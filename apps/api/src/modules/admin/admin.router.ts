import { Router } from 'express';
import { PharmacyVerificationSchema, UserRole } from '@medifind/shared';
import { authenticateJwt, requireRoles } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { adminController } from './admin.controller.js';

export const adminRouter: Router = Router();

adminRouter.use(authenticateJwt, requireRoles(UserRole.ADMIN));

adminRouter.get('/pharmacies/pending', adminController.getVerificationQueue.bind(adminController));

adminRouter.post(
  '/pharmacies/:pharmacyId/verify',
  validateBody(PharmacyVerificationSchema),
  adminController.verifyPharmacy.bind(adminController)
);

adminRouter.get('/audit-logs', adminController.getAuditLogs.bind(adminController));
