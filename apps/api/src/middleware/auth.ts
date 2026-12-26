import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '@medifind/config';
import { prisma } from '@medifind/db';
import { JwtTokenPayload, UserRole, VerifyStatus } from '@medifind/shared';
import { AppError } from './errorHandler.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: JwtTokenPayload;
    }
  }
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function authenticateJwt(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Missing Bearer token.', 401);
  }

  const token = authHeader.substring(7);
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtTokenPayload;
    req.user = decoded;
    next();
  } catch {
    throw new AppError('Invalid or expired authentication token', 401);
  }
}

export function optionalAuthenticateJwt(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.substring(7);
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtTokenPayload;
    req.user = decoded;
  } catch {
    // Ignore invalid token in optional auth
  }
  next();
}

export function requireRoles(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    if (!roles.includes(req.user.role)) {
      throw new AppError(
        `Forbidden: role '${req.user.role}' lacks permission for this action`,
        403
      );
    }

    next();
  };
}

/**
 * Resource-level check per plan §5.5:
 * User must be ADMIN or an active member of the pharmacy, and pharmacy must be VERIFIED.
 */
export async function canEditInventory(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    const pharmacyId = req.params.pharmacyId || req.body.pharmacyId;
    if (!pharmacyId || typeof pharmacyId !== 'string') {
      throw new AppError('pharmacyId is required for this action', 400);
    }

    if (!UUID_REGEX.test(pharmacyId)) {
      throw new AppError('Invalid pharmacyId format', 400);
    }

    if (req.user.role === UserRole.ADMIN) {
      return next();
    }

    const pharmacy = await prisma.pharmacy.findFirst({
      where: { id: pharmacyId, deletedAt: null },
      include: {
        members: {
          where: { userId: req.user.userId },
        },
      },
    });

    if (!pharmacy) {
      throw new AppError('Pharmacy not found', 404);
    }

    if (pharmacy.verifyStatus !== VerifyStatus.VERIFIED) {
      throw new AppError(
        'Pharmacy must be verified by admin before updating inventory',
        403
      );
    }

    if (pharmacy.members.length === 0) {
      throw new AppError('You are not a registered member of this pharmacy', 403);
    }

    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Resource-level check for viewing inventory:
 * User must be ADMIN or an active member of the pharmacy.
 * Prevents IDOR where unauthorized users dump private inventory data.
 */
export async function canViewInventory(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    const pharmacyId = req.params.pharmacyId || req.body.pharmacyId;
    if (!pharmacyId || typeof pharmacyId !== 'string') {
      throw new AppError('pharmacyId is required for this action', 400);
    }

    if (!UUID_REGEX.test(pharmacyId)) {
      throw new AppError('Invalid pharmacyId format', 400);
    }

    if (req.user.role === UserRole.ADMIN) {
      return next();
    }

    const pharmacy = await prisma.pharmacy.findFirst({
      where: { id: pharmacyId, deletedAt: null },
      include: {
        members: {
          where: { userId: req.user.userId },
        },
      },
    });

    if (!pharmacy) {
      throw new AppError('Pharmacy not found', 404);
    }

    if (pharmacy.members.length === 0) {
      throw new AppError('Forbidden: you are not a registered member of this pharmacy', 403);
    }

    next();
  } catch (err) {
    next(err);
  }
}
