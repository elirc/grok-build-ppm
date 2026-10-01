import { RequestHandler, Router } from 'express';
import { z } from 'zod';
import * as projectService from '../services/projectService';

const router = Router();
const projectInput = z.object({
  name: z.string().trim().min(1),
  description: z.string().trim().nullable().optional(),
  portfolioId: z.string().trim().min(1),
}).strict();
const asyncHandler = (handler: RequestHandler): RequestHandler => (req, res, next) => {
  void Promise.resolve(handler(req, res, next)).catch(next);
};

router.get('/', asyncHandler(async (req, res) => {
  const portfolioId = typeof req.query.portfolioId === 'string' ? req.query.portfolioId : undefined;
  res.json({ data: await projectService.getAllProjects(portfolioId) });
}));

router.post('/', asyncHandler(async (req, res) => {
  const data = projectInput.parse(req.body);
  res.status(201).json({ data: await projectService.createProject(data) });
}));

export default router;
