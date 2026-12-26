import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { logger } from '../lib/logger.js';

export class AppError extends Error {
  public statusCode: number;
  public details?: unknown;

  constructor(message: string, statusCode = 400, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      ...(process.env.NODE_ENV !== 'production' && err.details !== undefined
        ? { details: err.details }
        : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation failed',
      issues: err.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      })),
    });
    return;
  }

  if (err && typeof err === 'object' && 'name' in err && err.name === 'JsonWebTokenError') {
    res.status(401).json({ error: 'Invalid authentication token' });
    return;
  }

  if (err && typeof err === 'object' && 'name' in err && err.name === 'TokenExpiredError') {
    res.status(401).json({ error: 'Authentication token has expired' });
    return;
  }

  logger.error('unhandled_server_error', {
    reqId: req.requestId,
    method: req.method,
    path: req.originalUrl.split('?')[0],
    error: err instanceof Error ? err.message : String(err),
  });

  res.status(500).json({
    error: 'Internal server error',
    ...(req.requestId ? { requestId: req.requestId } : {}),
  });
}
