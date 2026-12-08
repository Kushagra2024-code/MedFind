import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from '@medifind/config';
import { errorHandler } from './middleware/errorHandler.js';
import { adminRouter } from './modules/admin/admin.router.js';
import { authRouter } from './modules/auth/auth.router.js';
import { equivalenceRouter } from './modules/equivalence/equivalence.router.js';
import { healthRouter } from './modules/health/health.router.js';
import { medicinesRouter } from './modules/medicines/medicines.router.js';
import { pharmaciesRouter } from './modules/pharmacies/pharmacies.router.js';
import { pricesRouter } from './modules/prices/prices.router.js';
import { reviewsRouter } from './modules/reviews/reviews.router.js';
import { schemesRouter } from './modules/schemes/schemes.router.js';
import { uploadsRouter } from './modules/uploads/uploads.router.js';
import { aiRouter } from './modules/ai/ai.router.js';
import { basketRouter } from './modules/basket/basket.router.js';
import { requestsRouter, reservationsRouter } from './modules/requests/requests.router.js';

export const app: express.Express = express();

// Security Middlewares
app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json({ limit: '5mb' }));

// Rate Limiting (100 requests per 15 mins for standard endpoints)
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests from this IP, please try again later.' },
});
app.use(globalLimiter);

// API Route Registry
app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/medicines', medicinesRouter);
app.use('/api/medicines', equivalenceRouter);
app.use('/api/pharmacies', pharmaciesRouter);
app.use('/api/prices', pricesRouter);
app.use('/api/schemes', schemesRouter);
app.use('/api/admin', adminRouter);
app.use('/api/reviews', reviewsRouter);
app.use('/api/uploads', uploadsRouter);
app.use('/api/ai', aiRouter);
app.use('/api/basket', basketRouter);
app.use('/api/requests', requestsRouter);
app.use('/api/reservations', reservationsRouter);

// Centralized Error Handling
app.use(errorHandler);

if (process.env.NODE_ENV !== 'test') {
  const server = app.listen(env.PORT, () => {
    // eslint-disable-next-line no-console
    console.info(`🚀 MediFind API server listening on http://localhost:${env.PORT}`);
  });

  const shutdown = () => {
    // eslint-disable-next-line no-console
    console.info('Gracefully shutting down MediFind API...');
    server.close(() => {
      process.exit(0);
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}
