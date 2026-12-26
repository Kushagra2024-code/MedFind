import { Router } from 'express';
import {
  GoogleAuthSchema,
  LoginSchema,
  RefreshTokenSchema,
  RegisterSchema,
} from '@medifind/shared';
import { createRateLimiter } from '../../lib/rateLimit.js';
import { validateBody } from '../../middleware/validate.js';
import { authController } from './auth.controller.js';

export const authRouter: Router = Router();

// Dedicated strict rate limiter on sensitive authentication endpoints to prevent brute-force attacks
const authLimiter = createRateLimiter({
  prefix: 'auth',
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15, // max 15 requests per IP
  message: { error: 'Too many authentication attempts, please try again in 15 minutes.' },
  skipInTest: true,
});

authRouter.post(
  '/register',
  authLimiter,
  validateBody(RegisterSchema),
  authController.register.bind(authController)
);

authRouter.post(
  '/login',
  authLimiter,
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
  authLimiter,
  validateBody(GoogleAuthSchema),
  authController.googleAuth.bind(authController)
);
