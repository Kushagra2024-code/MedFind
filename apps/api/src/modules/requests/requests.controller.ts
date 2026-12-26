import type { Request, Response, NextFunction } from 'express';
import {
  createMedicineRequestSchema,
  createReservationSchema,
  getNearbyRequestsQuerySchema,
} from './requests.schema.js';
import { requestsService } from './requests.service.js';

export class RequestsController {
  async broadcastRequest(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = createMedicineRequestSchema.parse(req.body);
      const result = await requestsService.broadcastMissingMedicine(parsed);
      return res.status(201).json({
        success: true,
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  }

  async createReservation(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = createReservationSchema.parse(req.body);
      const result = await requestsService.createReservation(parsed);
      return res.status(201).json({
        success: true,
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  }

  async getNearbyRequests(req: Request, res: Response, next: NextFunction) {
    try {
      const { lat, lng, radius } = getNearbyRequestsQuerySchema.parse(req.query);

      const requests = await requestsService.getNearbyRequests(lat, lng, radius);
      return res.json({
        success: true,
        data: requests,
      });
    } catch (err) {
      return next(err);
    }
  }
}

export const requestsController = new RequestsController();
