// =============================================================================
// TASK SERVICE
// =============================================================================
//
// This layer contains business logic for tasks.
//
// Current responsibilities (will grow in later phases):
// - Orchestrating data access
// - Enforcing business rules
// - Keeping controllers thin
//
// Why this layer exists (important for mid-level understanding):
// - Routes should not talk to the database directly.
// - Business logic can be tested in isolation.
// - Multiple entry points (HTTP, background jobs, GraphQL, etc.) can reuse the same logic.
//
// In Phase 2 we will add:
// - Permission checks (does the user have access to this project?)
// - Status transition validation
// - Automatic activity log creation
// - Dependency checking
// =============================================================================

import { prisma } from '../lib/prisma';
import { Prisma } from '@prisma/client';
import { z } from 'zod';

const taskStatus = z.enum(['TODO', 'IN_PROGRESS', 'DONE', 'BLOCKED']);
const dueDate = z.string().datetime({ offset: true }).transform((value) => new Date(value)).nullable().optional();

export const createTaskSchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().nullable().optional(),
  status: taskStatus.optional(),
  projectId: z.string().trim().min(1),
  assigneeId: z.string().trim().min(1).nullable().optional(),
  dueDate,
}).strict();

export const updateTaskSchema = z.object({
  title: z.string().trim().min(1).optional(),
  description: z.string().trim().nullable().optional(),
  status: taskStatus.optional(),
  projectId: z.string().trim().min(1).optional(),
  assigneeId: z.string().trim().min(1).nullable().optional(),
  dueDate,
}).strict().refine((value) => Object.keys(value).length > 0, { message: 'At least one task field is required.' });

export type CreateTaskInput = z.input<typeof createTaskSchema>;
export type UpdateTaskInput = z.input<typeof updateTaskSchema>;
export type ParsedCreateTaskInput = z.output<typeof createTaskSchema>;
export type ParsedUpdateTaskInput = z.output<typeof updateTaskSchema>;

export async function getAllTasks() {
  return prisma.task.findMany({
    include: {
      assignee: {
        select: { id: true, name: true, email: true }
      }
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getTaskById(id: string) {
  return prisma.task.findUnique({
    where: { id },
    include: {
      assignee: { select: { id: true, name: true } },
      comments: true,
    },
  });
}

export async function createTask(input: unknown) {
  const data = createTaskSchema.parse(input);
  return prisma.task.create({
    data: {
      title: data.title,
      description: data.description ?? null,
      projectId: data.projectId,
      assigneeId: data.assigneeId ?? null,
      dueDate: data.dueDate ?? null,
      status: data.status,
    },
  });
}

export async function updateTask(id: string, input: unknown) {
  const data = updateTaskSchema.parse(input);
  try {
    return await prisma.task.update({
      where: { id },
      data,
    });
  } catch (error) {
    if (isMissingRecord(error)) return null;
    throw error;
  }
}

export async function deleteTask(id: string) {
  try {
    await prisma.task.delete({ where: { id } });
    return true;
  } catch (error) {
    if (isMissingRecord(error)) return false;
    throw error;
  }
}

function isMissingRecord(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025';
}
