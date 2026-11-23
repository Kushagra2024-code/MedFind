import { prisma } from '@medifind/db';
import { UserRole, VerifyStatus } from '@medifind/shared';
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
    const existing = await prisma.pharmacy.findUnique({
      where: { id: pharmacyId },
    });

    if (!existing) {
      throw new AppError('Pharmacy not found', 404);
    }

    const updated = await prisma.pharmacy.update({
      where: { id: pharmacyId },
      data: {
        verifyStatus: status as any,
        verifiedAt: new Date(),
        verifiedBy: adminId,
      },
    });

    await auditService.logAction({
      actorId: adminId,
      actorRole: UserRole.ADMIN,
      action: status === VerifyStatus.VERIFIED ? 'PHARMACY_VERIFIED' : 'PHARMACY_REJECTED',
      entity: 'pharmacies',
      entityId: pharmacyId,
      before: { verifyStatus: existing.verifyStatus },
      after: { verifyStatus: status, notes },
      ipAddress,
    });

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
