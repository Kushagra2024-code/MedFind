import { prisma } from '@medifind/db';
import { ReviewStatus, ReviewTaskActionDto, UserRole } from '@medifind/shared';
import { AppError } from '../../middleware/errorHandler.js';
import { auditService } from '../audit/audit.service.js';

export class ReviewsService {
  async getTasks(status?: ReviewStatus) {
    return prisma.reviewTask.findMany({
      where: status ? { status: status as any } : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        assignee: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });
  }

  async getTaskById(taskId: string) {
    const task = await prisma.reviewTask.findUnique({
      where: { id: taskId },
    });
    if (!task) {
      throw new AppError('Review task not found', 404);
    }
    return task;
  }

  async processTask(
    taskId: string,
    dto: ReviewTaskActionDto,
    reviewerId: string,
    reviewerRole: UserRole,
    ipAddress?: string
  ) {
    const task = await prisma.reviewTask.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new AppError('Review task not found', 404);
    }

    if (reviewerRole !== UserRole.CLINICAL_REVIEWER && reviewerRole !== UserRole.ADMIN) {
      throw new AppError('Only clinical reviewers can decide equivalence tasks', 403);
    }

    // Update task
    const updatedTask = await prisma.reviewTask.update({
      where: { id: taskId },
      data: {
        status: dto.status as any,
        decisionNote: dto.decisionNote,
        assignedTo: reviewerId,
        decidedAt: new Date(),
      },
    });

    // Update corresponding target entity
    if (task.kind === 'CLASS_APPROVAL') {
      await prisma.equivalenceClass.update({
        where: { id: task.refId },
        data: {
          status: dto.status as any,
          approvedBy: reviewerId,
          approvedAt: new Date(),
          notes: dto.decisionNote,
        },
      });
    } else if (task.kind === 'TIER_B_EDGE') {
      await prisma.alternativeMapping.update({
        where: { id: task.refId },
        data: {
          status: dto.status as any,
          approvedBy: reviewerId,
          approvedAt: new Date(),
        },
      });
    }

    await auditService.logAction({
      actorId: reviewerId,
      actorRole: reviewerRole,
      action: `REVIEW_TASK_${dto.status}`,
      entity: 'review_tasks',
      entityId: taskId,
      before: { status: task.status },
      after: { status: dto.status, note: dto.decisionNote, kind: task.kind, refId: task.refId },
      ipAddress,
    });

    return updatedTask;
  }
}

export const reviewsService = new ReviewsService();
