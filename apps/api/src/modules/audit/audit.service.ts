import crypto from 'crypto';
import { env } from '@medifind/config';
import { prisma } from '@medifind/db';
import { UserRole } from '@medifind/shared';

export interface AuditLogEntry {
  actorId?: string;
  actorRole?: UserRole;
  action: string;
  entity: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
  ipAddress?: string;
}

export class AuditService {
  /**
   * Writes an immutable audit log entry.
   * IP address is hashed with HMAC-SHA256 keyed with a server secret for privacy compliance.
   */
  async logAction(entry: AuditLogEntry): Promise<void> {
    const ipHash = entry.ipAddress
      ? crypto.createHmac('sha256', env.JWT_SECRET).update(entry.ipAddress).digest('hex')
      : null;

    await prisma.auditLog.create({
      data: {
        actorId: entry.actorId ?? null,
        actorRole: (entry.actorRole as any) ?? null,
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId,
        before: (entry.before as any) ?? null,
        after: (entry.after as any) ?? null,
        ipHash,
      },
    });
  }
}

export const auditService = new AuditService();
