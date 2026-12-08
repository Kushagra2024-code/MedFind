import { Router } from 'express';
import { aiController } from './ai.controller.js';

export const aiRouter: Router = Router();

aiRouter.post('/intent', aiController.getIntent.bind(aiController));
aiRouter.post('/explain', aiController.getExplanation.bind(aiController));
aiRouter.post('/extract-prescription', aiController.extractPrescription.bind(aiController));
aiRouter.post('/chat', aiController.chat.bind(aiController));
