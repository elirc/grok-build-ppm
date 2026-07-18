import { Router } from 'express';
import * as portfolioService from '../services/portfolioService';

const router = Router();

router.get('/', async (req, res) => {
  const portfolios = await portfolioService.getAllPortfolios();
  res.json({ data: portfolios });
});

router.post('/', async (req, res) => {
  const portfolio = await portfolioService.createPortfolio(req.body);
  res.status(201).json({ data: portfolio });
});

export default router;
