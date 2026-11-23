import { Router } from 'express';
import { ReviewTaskActionSchema, UserRole } from '@medifind/shared';
import { authenticateJwt, requireRoles } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { reviewsController } from './reviews.controller.js';

export const reviewsRouter: Router = Router();

reviewsRouter.use(
  authenticateJwt,
  requireRoles(UserRole.CLINICAL_REVIEWER, UserRole.ADMIN)
);

reviewsRouter.get('/tasks', reviewsController.getTasks.bind(reviewsController));
reviewsRouter.get('/tasks/:id', reviewsController.getTask.bind(reviewsController));

reviewsRouter.post(
  '/tasks/:id/decision',
  validateBody(ReviewTaskActionSchema),
  reviewsController.processTask.bind(reviewsController)
);
