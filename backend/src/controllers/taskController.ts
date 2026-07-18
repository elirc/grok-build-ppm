// =============================================================================
// TASK CONTROLLER
// =============================================================================
//
// Controllers sit between routes and services.
//
// Responsibilities:
// - Extract data from the request (params, body, query)
// - Call the appropriate service
// - Shape the response
//
// They should remain relatively thin. Heavy logic belongs in services.
//
// This separation becomes very valuable once you have multiple ways to trigger
// the same action (HTTP, CLI, background job, GraphQL, etc.).
// =============================================================================

import { Request, Response } from 'express';
import * as taskService from '../services/taskService';

export async function getTasks(req: Request, res: Response) {
  const tasks = await taskService.getAllTasks();
  res.json({ data: tasks });
}

export async function getTask(req: Request, res: Response) {
  const task = await taskService.getTaskById(req.params.id);
  
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }
  
  res.json({ data: task });
}

export async function createTask(req: Request, res: Response) {
  const task = await taskService.createTask(req.body);
  res.status(201).json({ data: task });
}

export async function updateTask(req: Request, res: Response) {
  const task = await taskService.updateTask(req.params.id, req.body);
  
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }
  
  res.json({ data: task });
}

export async function deleteTask(req: Request, res: Response) {
  const success = await taskService.deleteTask(req.params.id);
  
  if (!success) {
    return res.status(404).json({ error: 'Task not found' });
  }
  
  res.status(204).send();
}
