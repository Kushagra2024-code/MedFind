import { env } from '@medifind/config';
import { prisma } from '@medifind/db';
import { ReviewStatus, ReviewTaskActionDto, UserRole } from '@medifind/shared';
import { enqueueJob } from '../../lib/queue.js';
import { AppError } from '../../middleware/errorHandler.js';
import { auditService } from '../audit/audit.service.js';

export class ReviewsService {
  async getTasks(status?: ReviewStatus, limit = 50, offset = 0) {
    const where = status ? { status: status as any } : undefined;
    const [tasks, total] = await Promise.all([
      prisma.reviewTask.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
        include: {
          assignee: {
            select: { id: true, fullName: true, email: true },
          },
        },
      }),
      prisma.reviewTask.count({ where }),
    ]);
    return { tasks, total };
  }

  async getTaskById(taskId: string) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(taskId)) {
      throw new AppError('Invalid taskId format', 400);
    }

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

    const updatedTask = await prisma.$transaction(async (tx) => {
      const taskRow = await tx.reviewTask.update({
        where: { id: taskId },
        data: {
          status: dto.status as any,
          decisionNote: dto.decisionNote,
          assignedTo: reviewerId,
          decidedAt: new Date(),
        },
      });

      if (task.kind === 'CLASS_APPROVAL') {
        await tx.equivalenceClass.update({
          where: { id: task.refId },
          data: {
            status: dto.status as any,
            approvedBy: reviewerId,
            approvedAt: new Date(),
            notes: dto.decisionNote,
          },
        });
      } else if (task.kind === 'TIER_B_EDGE') {
        await tx.alternativeMapping.update({
          where: { id: task.refId },
          data: {
            status: dto.status as any,
            approvedBy: reviewerId,
            approvedAt: new Date(),
          },
        });
      }

      return taskRow;
    });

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

    if (task.kind === 'CLASS_APPROVAL' && dto.status === ReviewStatus.APPROVED) {
      const comps = await prisma.medicineComposition.findMany({
        where: { medicine: { classId: task.refId, deletedAt: null } },
        select: { ingredientId: true },
        distinct: ['ingredientId'],
      });
      if (comps.length > 0) {
        void enqueueJob('equivalence.recompute', {
          ingredientIds: comps.map((c) => c.ingredientId),
          ruleVersion: env.EQUIVALENCE_ENGINE_VERSION,
        });
      }
    }

    return updatedTask;
  }
}

export const reviewsService = new ReviewsService();
