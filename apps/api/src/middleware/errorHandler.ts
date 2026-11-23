import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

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
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      details: err.details,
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

  // eslint-disable-next-line no-console
  console.error('Unhandled internal server error:', err);

  res.status(500).json({
    error: 'Internal server error',
  });
}
