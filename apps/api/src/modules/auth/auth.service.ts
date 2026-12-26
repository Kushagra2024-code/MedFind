import argon2 from 'argon2';
import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import { env } from '@medifind/config';
import { prisma } from '@medifind/db';
import {
  AuthResponse,
  AuthUser,
  JwtTokenPayload,
  LoginDto,
  RegisterDto,
  UserRole,
} from '@medifind/shared';
import { AppError } from '../../middleware/errorHandler.js';
import { auditService } from '../audit/audit.service.js';
import { authRepository } from './auth.repository.js';

const googleOAuthClient = new OAuth2Client();

export class AuthService {
  async register(
    data: RegisterDto,
    ipAddress?: string,
    userAgent?: string
  ): Promise<{ auth: AuthResponse; refreshToken: string }> {
    const existing = await authRepository.findByEmail(data.email);
    if (existing) {
      throw new AppError('Email is already registered', 409);
    }

    const passwordHash = await argon2.hash(data.password, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
    });

    const user = await authRepository.createUser({
      ...data,
      passwordHash,
    });

    await auditService.logAction({
      actorId: user.id,
      actorRole: user.role as UserRole,
      action: 'USER_REGISTERED',
      entity: 'users',
      entityId: user.id,
      ipAddress,
    });

    return this.generateSession(user, userAgent);
  }

  async login(
    data: LoginDto,
    ipAddress?: string,
    userAgent?: string
  ): Promise<{ auth: AuthResponse; refreshToken: string }> {
    const user = await authRepository.findByEmail(data.email);
    if (!user || !user.passwordHash) {
      throw new AppError('Invalid email or password', 401);
    }

    const valid = await argon2.verify(user.passwordHash, data.password);
    if (!valid) {
      throw new AppError('Invalid email or password', 401);
    }

    if (!user.isActive) {
      throw new AppError('Account is disabled. Please contact support.', 403);
    }

    await authRepository.updateLastLogin(user.id);

    await auditService.logAction({
      actorId: user.id,
      actorRole: user.role as UserRole,
      action: 'USER_LOGIN',
      entity: 'users',
      entityId: user.id,
      ipAddress,
    });

    return this.generateSession(user, userAgent);
  }

  /**
   * Implements atomic refresh token rotation with family reuse detection per plan §5.5 & §6.4
   */
  async refresh(tokenString: string, userAgent?: string): Promise<{ auth: AuthResponse; refreshToken: string }> {
    const tokenHash = this.hashToken(tokenString);
    const newRefreshToken = crypto.randomBytes(40).toString('hex');
    const newExpiresAt = new Date();
    newExpiresAt.setDate(newExpiresAt.getDate() + env.JWT_REFRESH_EXPIRES_DAYS);

    type RefreshTxResult =
      | { status: 'OK'; user: NonNullable<Awaited<ReturnType<typeof authRepository.findById>>> }
      | { status: 'REUSED'; familyId: string };

    const txResult = await prisma.$transaction<RefreshTxResult>(async (tx) => {
      const existing = await tx.refreshToken.findUnique({
        where: { tokenHash },
      });

      if (!existing) {
        throw new AppError('Invalid refresh token', 401);
      }

      // Reuse detection: return familyId so revocation commits outside this transaction
      if (existing.usedAt || existing.revokedAt) {
        return { status: 'REUSED', familyId: existing.familyId };
      }

      if (new Date() > existing.expiresAt) {
        throw new AppError('Refresh token expired. Please log in again.', 401);
      }

      // Atomic conditional consume prevents concurrent 401 refresh race conditions
      const consumed = await tx.refreshToken.updateMany({
        where: { id: existing.id, usedAt: null, revokedAt: null },
        data: { usedAt: new Date() },
      });
      if (consumed.count !== 1) {
        return { status: 'REUSED', familyId: existing.familyId };
      }

      const foundUser = await tx.user.findUnique({
        where: { id: existing.userId },
        include: {
          pharmacyMemberships: {
            select: { pharmacyId: true },
            take: 1,
          },
        },
      });
      if (!foundUser || !foundUser.isActive) {
        throw new AppError('User not found or account inactive', 401);
      }

      await tx.refreshToken.create({
        data: {
          userId: foundUser.id,
          familyId: existing.familyId,
          tokenHash: this.hashToken(newRefreshToken),
          expiresAt: newExpiresAt,
          userAgent,
        },
      });

      return { status: 'OK', user: foundUser };
    });

    if (txResult.status === 'REUSED') {
      await authRepository.revokeFamily(txResult.familyId);
      throw new AppError('Refresh token reuse detected. All sessions revoked.', 401);
    }

    const accessToken = this.signAccessToken(txResult.user);

    return {
      auth: {
        user: this.mapUser(txResult.user),
        accessToken,
      },
      refreshToken: newRefreshToken,
    };
  }

  async logout(tokenString?: string): Promise<void> {
    if (!tokenString) return;
    const tokenHash = this.hashToken(tokenString);
    const existing = await authRepository.findRefreshToken(tokenHash);
    if (existing) {
      await authRepository.revokeFamily(existing.familyId);
    }
  }

  async googleAuth(
    idToken: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<{ auth: AuthResponse; refreshToken: string }> {
    let email: string;
    let name: string;
    let googleSub: string;

    // Only allow simulated JWT decode in automated Vitest test environment
    if (process.env.NODE_ENV === 'test') {
      try {
        const decoded = jwt.decode(idToken) as any;
        if (!decoded || !decoded.sub || !decoded.email) {
          throw new Error('Invalid token payload');
        }
        email = decoded.email;
        name = decoded.name || 'Google User';
        googleSub = decoded.sub;
      } catch {
        throw new AppError('Invalid Google authentication token', 400);
      }
    } else {
      if (!env.GOOGLE_CLIENT_ID) {
        throw new AppError('Google OAuth is not configured on this server', 503);
      }

      try {
        const ticket = await googleOAuthClient.verifyIdToken({
          idToken,
          audience: env.GOOGLE_CLIENT_ID,
        });
        const payload = ticket.getPayload();

        if (!payload?.sub || !payload?.email) {
          throw new Error('Missing sub or email in Google token');
        }

        if (payload.email_verified !== true) {
          throw new AppError('Google email address must be verified', 401);
        }

        email = payload.email;
        name = payload.name || 'Google User';
        googleSub = payload.sub;
      } catch (err: any) {
        if (err instanceof AppError) throw err;
        throw new AppError('Invalid or unverified Google authentication token', 401);
      }
    }

    let user = await authRepository.findByGoogleSub(googleSub);
    if (!user) {
      user = await authRepository.findByEmail(email);
      if (user) {
        user = await authRepository.linkGoogleSub(user.id, googleSub);
      } else {
        user = await authRepository.createUser({
          email,
          fullName: name,
          googleSub,
          role: UserRole.CITIZEN,
          language: 'en',
          password: '',
        });
      }
    }

    if (!user.isActive) {
      throw new AppError('Account is disabled. Please contact support.', 403);
    }

    await authRepository.updateLastLogin(user.id);

    await auditService.logAction({
      actorId: user.id,
      actorRole: user.role as UserRole,
      action: 'USER_GOOGLE_LOGIN',
      entity: 'users',
      entityId: user.id,
      ipAddress,
    });

    return this.generateSession(user, userAgent);
  }

  private async generateSession(
    user: any,
    userAgent?: string
  ): Promise<{ auth: AuthResponse; refreshToken: string }> {
    const accessToken = this.signAccessToken(user);
    const rawRefreshToken = crypto.randomBytes(40).toString('hex');
    const familyId = crypto.randomUUID();

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + env.JWT_REFRESH_EXPIRES_DAYS);

    await authRepository.createRefreshToken({
      userId: user.id,
      familyId,
      tokenHash: this.hashToken(rawRefreshToken),
      expiresAt,
      userAgent,
    });

    return {
      auth: {
        user: this.mapUser(user),
        accessToken,
      },
      refreshToken: rawRefreshToken,
    };
  }

  private signAccessToken(user: any): string {
    const payload: JwtTokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role as UserRole,
      language: user.language,
    };

    return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
      expiresIn: (env.JWT_ACCESS_EXPIRES_IN || '15m') as any,
    });
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private mapUser(user: any): AuthUser {
    const pharmacyId = user.pharmacyMemberships?.[0]?.pharmacyId;
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      language: user.language,
      ...(pharmacyId ? { pharmacyId } : {}),
    };
  }
}

export const authService = new AuthService();
