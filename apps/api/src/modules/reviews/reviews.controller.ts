import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { ReviewStatus, ReviewTaskActionDto, UserRole } from '@medifind/shared';
import { reviewsService } from './reviews.service.js';

const listTasksQuerySchema = z.object({
  status: z
    .enum([
      ReviewStatus.PENDING,
      ReviewStatus.APPROVED,
      ReviewStatus.REJECTED,
      ReviewStatus.NEEDS_INFO,
    ])
    .optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export class ReviewsController {
  async getTasks(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status, limit, offset } = listTasksQuerySchema.parse(req.query);
      const { tasks, total } = await reviewsService.getTasks(status, limit, offset);
      res.json({ tasks, total, limit, offset });
    } catch (err) {
      next(err);
    }
  }

  async getTask(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const task = await reviewsService.getTaskById(id);
      res.json(task);
    } catch (err) {
      next(err);
    }
  }

  async processTask(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const dto = req.body as ReviewTaskActionDto;
      const reviewerId = req.user!.userId;
      const reviewerRole = req.user!.role as UserRole;

      const result = await reviewsService.processTask(
        id,
        dto,
        reviewerId,
        reviewerRole,
        req.ip
      );

      res.json(result);
    } catch (err) {
      next(err);
    }
  }
}

export const reviewsController = new ReviewsController();
