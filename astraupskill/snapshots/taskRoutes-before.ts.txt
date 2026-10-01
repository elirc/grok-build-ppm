// =============================================================================
// TASK ROUTES (Updated to use Controller layer)
// =============================================================================

import { Router } from 'express';
import { z } from 'zod';
import * as taskController from '../controllers/taskController';

const router = Router();

const createTaskSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  projectId: z.string(),
  assigneeId: z.string().optional(),
  dueDate: z.string().datetime().optional(),
});

// GET /api/tasks
router.get('/', taskController.getTasks);

// GET /api/tasks/:id
router.get('/:id', taskController.getTask);

// POST /api/tasks
router.post('/', async (req, res, next) => {
  try {
    createTaskSchema.parse(req.body);
    await taskController.createTask(req, res);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    next(error);
  }
});

// PATCH /api/tasks/:id
router.patch('/:id', async (req, res, next) => {
  try {
    createTaskSchema.partial().parse(req.body);
    await taskController.updateTask(req, res);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    next(error);
  }
});

// DELETE /api/tasks/:id
router.delete('/:id', taskController.deleteTask);

export default router;
