import { NextFunction, Request, Response } from 'express';
import { env } from '@medifind/config';
import { AppError } from '../../middleware/errorHandler.js';
import { authService } from './auth.service.js';

const REFRESH_COOKIE_NAME = 'medifind_rt';

export class AuthController {
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { auth, refreshToken } = await authService.register(req.body, req.ip);

      res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
      });

      res.status(201).json(auth);
    } catch (err) {
      next(err);
    }
  }

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { auth, refreshToken } = await authService.login(req.body, req.ip);

      res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
      });

      res.json(auth);
    } catch (err) {
      next(err);
    }
  }

  async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const cookieToken = req.cookies[REFRESH_COOKIE_NAME];
      const bodyToken = req.body?.refreshToken;
      const token = cookieToken || bodyToken;

      if (!token) {
        throw new AppError('Refresh token required', 400);
      }

      // CSRF protection for cookie-based authentication
      if (cookieToken && !bodyToken && process.env.NODE_ENV !== 'test') {
        const origin = req.headers.origin || req.headers.referer;
        const allowedOrigins = env.CORS_ORIGIN.split(',').map((o) => o.trim());
        const customHeader = req.headers['x-requested-with'];
        const isAllowedOrigin =
          origin && allowedOrigins.some((allowed) => origin.startsWith(allowed));

        if (!isAllowedOrigin && customHeader !== 'XMLHttpRequest') {
          throw new AppError('CSRF protection: request origin not permitted for cookie refresh', 403);
        }
      }

      const userAgent = req.headers['user-agent'];

      const { auth, refreshToken } = await authService.refresh(token, userAgent);

      res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
      });

      res.json(auth);
    } catch (err) {
      next(err);
    }
  }

  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const token = req.cookies[REFRESH_COOKIE_NAME] || req.body?.refreshToken;
      await authService.logout(token);

      res.clearCookie(REFRESH_COOKIE_NAME);
      res.json({ message: 'Successfully logged out' });
    } catch (err) {
      next(err);
    }
  }

  async googleAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { auth, refreshToken } = await authService.googleAuth(req.body.idToken, req.ip);

      res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
      });

      res.json(auth);
    } catch (err) {
      next(err);
    }
  }
}

export const authController = new AuthController();
