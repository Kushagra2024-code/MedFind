import type { Request, Response, NextFunction } from 'express';
import { createMedicineRequestSchema, createReservationSchema } from './requests.schema.js';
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
      const lat = parseFloat(req.query.lat as string) || 26.8467;
      const lng = parseFloat(req.query.lng as string) || 80.9462;
      const radiusKm = parseFloat(req.query.radius as string) || 5;

      const requests = await requestsService.getNearbyRequests(lat, lng, radiusKm);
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
