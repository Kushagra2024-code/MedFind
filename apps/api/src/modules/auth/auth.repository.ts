import { prisma, User, RefreshToken } from '@medifind/db';
import { RegisterDto, UserRole } from '@medifind/shared';

const userWithPharmacyInclude = {
  pharmacyMemberships: {
    select: { pharmacyId: true },
    take: 1,
  },
} as const;

export type UserWithPharmacy = User & {
  pharmacyMemberships?: Array<{ pharmacyId: string }>;
};

export class AuthRepository {
  async findByEmail(email: string): Promise<UserWithPharmacy | null> {
    return prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
      include: userWithPharmacyInclude,
    });
  }

  async findById(id: string): Promise<UserWithPharmacy | null> {
    return prisma.user.findUnique({
      where: { id },
      include: userWithPharmacyInclude,
    });
  }

  async findByGoogleSub(sub: string): Promise<UserWithPharmacy | null> {
    return prisma.user.findUnique({
      where: { googleSub: sub },
      include: userWithPharmacyInclude,
    });
  }

  async createUser(data: RegisterDto & { passwordHash?: string; googleSub?: string }): Promise<UserWithPharmacy> {
    return prisma.user.create({
      data: {
        email: data.email,
        passwordHash: data.passwordHash,
        googleSub: data.googleSub,
        fullName: data.fullName,
        role: data.role as any,
        language: data.language ?? 'en',
      },
      include: userWithPharmacyInclude,
    });
  }

  async updateLastLogin(id: string): Promise<void> {
    await prisma.user.update({
      where: { id },
      data: { lastLoginAt: new Date() },
    });
  }

  async linkGoogleSub(id: string, googleSub: string): Promise<UserWithPharmacy> {
    return prisma.user.update({
      where: { id },
      data: { googleSub },
      include: userWithPharmacyInclude,
    });
  }

  async createRefreshToken(data: {
    userId: string;
    familyId: string;
    tokenHash: string;
    expiresAt: Date;
    userAgent?: string;
  }): Promise<RefreshToken> {
    return prisma.refreshToken.create({
      data,
    });
  }

  async findRefreshToken(tokenHash: string): Promise<RefreshToken | null> {
    return prisma.refreshToken.findUnique({
      where: { tokenHash },
    });
  }

  async markTokenUsed(id: string): Promise<void> {
    await prisma.refreshToken.update({
      where: { id },
      data: { usedAt: new Date() },
    });
  }

  async revokeFamily(familyId: string): Promise<void> {
    await prisma.refreshToken.updateMany({
      where: { familyId },
      data: { revokedAt: new Date() },
    });
  }

  async revokeToken(id: string): Promise<void> {
    await prisma.refreshToken.update({
      where: { id },
      data: { revokedAt: new Date() },
    });
  }
}

export const authRepository = new AuthRepository();
