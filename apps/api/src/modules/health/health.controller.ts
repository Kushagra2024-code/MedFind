import { Request, Response } from 'express';
import { prisma } from '@medifind/db';

export class HealthController {
  async check(_req: Request, res: Response): Promise<void> {
    const start = Date.now();
    let dbStatus = 'UP';
    let dbError: string | undefined;

    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch (err: any) {
      dbStatus = 'DOWN';
      dbError = process.env.NODE_ENV === 'production' ? 'Database connection error' : err.message;
    }

    const latencyMs = Date.now() - start;
    const isHealthy = dbStatus === 'UP';

    res.status(isHealthy ? 200 : 503).json({
      status: isHealthy ? 'OK' : 'DEGRADED',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      database: {
        status: dbStatus,
        latencyMs,
        error: dbError,
      },
      version: '0.1.0',
    });
  }

  live(_req: Request, res: Response): void {
    res.status(200).json({ status: 'OK', uptime: Math.floor(process.uptime()) });
  }

  async ready(req: Request, res: Response): Promise<void> {
    await this.check(req, res);
  }
}

export const healthController = new HealthController();
