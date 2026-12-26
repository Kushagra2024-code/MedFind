import { prisma } from '@medifind/db';
import { UserRole, VerifyStatus } from '@medifind/shared';
import { enqueueJob } from '../../lib/queue.js';
import { AppError } from '../../middleware/errorHandler.js';
import { auditService } from '../audit/audit.service.js';

export class AdminService {
  async getPendingPharmacies() {
    return prisma.pharmacy.findMany({
      where: { verifyStatus: VerifyStatus.PENDING, deletedAt: null },
      include: {
        documents: true,
        members: {
          include: {
            user: {
              select: { id: true, email: true, fullName: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async verifyPharmacy(
    pharmacyId: string,
    status: VerifyStatus,
    adminId: string,
    notes?: string,
    ipAddress?: string
  ) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(pharmacyId)) {
      throw new AppError('Invalid pharmacyId format', 400);
    }

    const existing = await prisma.pharmacy.findFirst({
      where: { id: pharmacyId, deletedAt: null },
      include: {
        members: {
          select: { userId: true },
        },
      },
    });

    if (!existing) {
      throw new AppError('Pharmacy not found', 404);
    }

    const updated = await prisma.pharmacy.update({
      where: { id: pharmacyId },
      data: {
        verifyStatus: status as any,
        verifiedAt: status === VerifyStatus.VERIFIED ? new Date() : null,
        verifiedBy: adminId,
      },
    });

    const auditAction =
      status === VerifyStatus.VERIFIED
        ? 'PHARMACY_VERIFIED'
        : status === VerifyStatus.SUSPENDED
          ? 'PHARMACY_SUSPENDED'
          : 'PHARMACY_REJECTED';

    await auditService.logAction({
      actorId: adminId,
      actorRole: UserRole.ADMIN,
      action: auditAction,
      entity: 'pharmacies',
      entityId: pharmacyId,
      before: { verifyStatus: existing.verifyStatus },
      after: { verifyStatus: status, notes },
      ipAddress,
    });

    const isVerified = status === VerifyStatus.VERIFIED;
    for (const member of existing.members) {
      void enqueueJob('notify.send', {
        userId: member.userId,
        type: 'PHARMACY_VERIFICATION',
        title: isVerified
          ? `Pharmacy verified: ${existing.name}`
          : `Pharmacy verification update: ${existing.name}`,
        message: isVerified
          ? 'Your pharmacy has been approved by MediFind administration and can now publish live inventory.'
          : `Your pharmacy verification status is ${status}.${notes ? ` Note: ${notes}` : ''}`,
        channels: ['IN_APP', 'EMAIL'],
      });
    }

    return updated;
  }

  async getAuditLogs(limit = 50) {
    return prisma.auditLog.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
    });
  }
}

export const adminService = new AdminService();
