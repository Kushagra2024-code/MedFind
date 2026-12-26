import { NextFunction, Request, Response } from 'express';
import { env } from '@medifind/config';
import { AppError } from '../../middleware/errorHandler.js';
import { authService } from './auth.service.js';

const REFRESH_COOKIE_NAME = 'medifind_rt';

function getRefreshCookieOptions() {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
    maxAge: env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
  };
}

function assertCsrfOrigin(req: Request): void {
  if (process.env.NODE_ENV === 'test') return;

  const originHeader = req.headers.origin || req.headers.referer;
  const allowedOrigins = env.CORS_ORIGIN.split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const customHeader = req.headers['x-requested-with'];

  let requestOrigin: string | null = null;
  if (originHeader) {
    try {
      requestOrigin = new URL(originHeader).origin;
    } catch {
      requestOrigin = null;
    }
  }

  const isAllowedOrigin = requestOrigin !== null && allowedOrigins.includes(requestOrigin);

  if (!isAllowedOrigin && customHeader !== 'XMLHttpRequest') {
    throw new AppError('CSRF protection: request origin not permitted for cookie operation', 403);
  }
}

export class AuthController {
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { auth, refreshToken } = await authService.register(
        req.body,
        req.ip,
        req.headers['user-agent']
      );

      res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());

      res.status(201).json(auth);
    } catch (err) {
      next(err);
    }
  }

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { auth, refreshToken } = await authService.login(
        req.body,
        req.ip,
        req.headers['user-agent']
      );

      res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());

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

      if (cookieToken && !bodyToken) {
        assertCsrfOrigin(req);
      }

      const userAgent = req.headers['user-agent'];

      const { auth, refreshToken } = await authService.refresh(token, userAgent);

      res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());

      res.json(auth);
    } catch (err) {
      next(err);
    }
  }

  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const cookieToken = req.cookies[REFRESH_COOKIE_NAME];
      const bodyToken = req.body?.refreshToken;
      if (cookieToken && !bodyToken) {
        assertCsrfOrigin(req);
      }

      const token = cookieToken || bodyToken;
      await authService.logout(token);

      const { maxAge: _maxAge, ...clearOpts } = getRefreshCookieOptions();
      res.clearCookie(REFRESH_COOKIE_NAME, clearOpts);
      res.json({ message: 'Successfully logged out' });
    } catch (err) {
      next(err);
    }
  }

  async googleAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { auth, refreshToken } = await authService.googleAuth(
        req.body.idToken,
        req.ip,
        req.headers['user-agent']
      );

      res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());

      res.json(auth);
    } catch (err) {
      next(err);
    }
  }
}

export const authController = new AuthController();
