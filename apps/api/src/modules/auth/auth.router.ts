import { Router } from 'express';
import {
  GoogleAuthSchema,
  LoginSchema,
  RefreshTokenSchema,
  RegisterSchema,
} from '@medifind/shared';
import { validateBody } from '../../middleware/validate.js';
import { authController } from './auth.controller.js';

export const authRouter: Router = Router();

authRouter.post(
  '/register',
  validateBody(RegisterSchema),
  authController.register.bind(authController)
);

authRouter.post(
  '/login',
  validateBody(LoginSchema),
  authController.login.bind(authController)
);

authRouter.post(
  '/refresh',
  validateBody(RefreshTokenSchema),
  authController.refresh.bind(authController)
);

authRouter.post('/logout', authController.logout.bind(authController));

authRouter.post(
  '/google',
  validateBody(GoogleAuthSchema),
  authController.googleAuth.bind(authController)
);
