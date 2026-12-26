import { Router } from 'express';
import { createRateLimiter } from '../../lib/rateLimit.js';
import { requestsController } from './requests.controller.js';

export const requestsRouter: Router = Router();
export const reservationsRouter: Router = Router();

const requestsLimiter = createRateLimiter({
  prefix: 'requests',
  windowMs: 15 * 60 * 1000,
  max: 30,
  skipInTest: true,
  message: { error: 'Too many community medicine requests. Please try again later.' },
});

const reservationsLimiter = createRateLimiter({
  prefix: 'reservations',
  windowMs: 15 * 60 * 1000,
  max: 15,
  skipInTest: true,
  message: { error: 'Too many reservation hold requests. Please try again later.' },
});

// /api/requests routes
requestsRouter.post('/', requestsLimiter, (req, res, next) =>
  requestsController.broadcastRequest(req, res, next)
);
requestsRouter.get('/nearby', requestsLimiter, (req, res, next) =>
  requestsController.getNearbyRequests(req, res, next)
);

// /api/reservations routes
reservationsRouter.post('/', reservationsLimiter, (req, res, next) =>
  requestsController.createReservation(req, res, next)
);
