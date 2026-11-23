import { Request, Response } from 'express';
import { env } from '@medifind/config';
import { authService } from './auth.service.js';

const REFRESH_COOKIE_NAME = 'medifind_rt';

export class AuthController {
  async register(req: Request, res: Response): Promise<void> {
    const { auth, refreshToken } = await authService.register(req.body, req.ip);

    res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
    });

    res.status(201).json(auth);
  }

  async login(req: Request, res: Response): Promise<void> {
    const { auth, refreshToken } = await authService.login(req.body, req.ip);

    res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
    });

    res.json(auth);
  }

  async refresh(req: Request, res: Response): Promise<void> {
    const token = req.cookies[REFRESH_COOKIE_NAME] || req.body.refreshToken;
    const userAgent = req.headers['user-agent'];

    const { auth, refreshToken } = await authService.refresh(token, userAgent);

    res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
    });

    res.json(auth);
  }

  async logout(req: Request, res: Response): Promise<void> {
    const token = req.cookies[REFRESH_COOKIE_NAME] || req.body.refreshToken;
    await authService.logout(token);

    res.clearCookie(REFRESH_COOKIE_NAME);
    res.json({ message: 'Successfully logged out' });
  }

  async googleAuth(req: Request, res: Response): Promise<void> {
    const { auth, refreshToken } = await authService.googleAuth(req.body.idToken, req.ip);

    res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
    });

    res.json(auth);
  }
}

export const authController = new AuthController();
