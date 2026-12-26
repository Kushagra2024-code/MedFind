import { Router } from 'express';
import { createRateLimiter } from '../../lib/rateLimit.js';
import { aiController } from './ai.controller.js';

export const aiRouter: Router = Router();

const aiLimiter = createRateLimiter({
  prefix: 'ai',
  windowMs: 15 * 60 * 1000,
  max: 20,
  skipInTest: true,
  message: { error: 'Too many AI requests. Please wait a few minutes before retrying.' },
});

const ocrLimiter = createRateLimiter({
  prefix: 'ai-ocr',
  windowMs: 15 * 60 * 1000,
  max: 8,
  skipInTest: true,
  message: { error: 'Too many prescription/strip extraction requests. Please try again later.' },
});

aiRouter.post('/intent', aiLimiter, aiController.getIntent.bind(aiController));
aiRouter.post('/explain', aiLimiter, aiController.getExplanation.bind(aiController));
aiRouter.post('/extract-prescription', ocrLimiter, aiController.extractPrescription.bind(aiController));
aiRouter.post('/chat', aiLimiter, aiController.chat.bind(aiController));
