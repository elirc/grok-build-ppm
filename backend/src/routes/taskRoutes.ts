// =============================================================================
// TASK ROUTES (Updated to use Controller layer)
// =============================================================================

import { RequestHandler, Router } from 'express';
import * as taskController from '../controllers/taskController';

const router = Router();

const asyncHandler = (handler: RequestHandler): RequestHandler => (req, res, next) => {
  void Promise.resolve(handler(req, res, next)).catch(next);
};

// GET /api/tasks
router.get('/', asyncHandler(taskController.getTasks));

// GET /api/tasks/:id
router.get('/:id', asyncHandler(taskController.getTask));

// POST /api/tasks
router.post('/', asyncHandler(taskController.createTask));

// PATCH /api/tasks/:id
router.patch('/:id', asyncHandler(taskController.updateTask));

// DELETE /api/tasks/:id
router.delete('/:id', asyncHandler(taskController.deleteTask));

export default router;
