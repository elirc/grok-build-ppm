import { Router } from 'express';
import { z } from 'zod';
import * as portfolioService from '../services/portfolioService';

const router = Router();
const asyncHandler = (handler: import('express').RequestHandler): import('express').RequestHandler => (req, res, next) => {
  void Promise.resolve(handler(req, res, next)).catch(next);
};
const portfolioInput = z.object({
  name: z.string().trim().min(1),
  description: z.string().trim().nullable().optional(),
  organizationId: z.string().trim().min(1),
}).strict();

router.get('/', asyncHandler(async (req, res) => {
  const portfolios = await portfolioService.getAllPortfolios();
  res.json({ data: portfolios });
}));

router.post('/', asyncHandler(async (req, res) => {
  const portfolio = await portfolioService.createPortfolio(portfolioInput.parse(req.body));
  res.status(201).json({ data: portfolio });
}));

export default router;
