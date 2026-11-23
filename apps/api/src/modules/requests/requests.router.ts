import { Router } from 'express';
import { requestsController } from './requests.controller.js';

export const requestsRouter: Router = Router();
export const reservationsRouter: Router = Router();

// /api/requests routes
requestsRouter.post('/', (req, res, next) => requestsController.broadcastRequest(req, res, next));
requestsRouter.get('/nearby', (req, res, next) => requestsController.getNearbyRequests(req, res, next));

// /api/reservations routes
reservationsRouter.post('/', (req, res, next) => requestsController.createReservation(req, res, next));
