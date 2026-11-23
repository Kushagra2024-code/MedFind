import { Request, Response } from 'express';
import { ReviewStatus, ReviewTaskActionDto, UserRole } from '@medifind/shared';
import { reviewsService } from './reviews.service.js';

export class ReviewsController {
  async getTasks(req: Request, res: Response): Promise<void> {
    const status = req.query.status as ReviewStatus | undefined;
    const tasks = await reviewsService.getTasks(status);
    res.json({ tasks, total: tasks.length });
  }

  async getTask(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const task = await reviewsService.getTaskById(id);
    res.json(task);
  }

  async processTask(req: Request, res: Response): Promise<void> {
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
  }
}

export const reviewsController = new ReviewsController();
