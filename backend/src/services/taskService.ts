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

export async function createTask(data: {
  title: string;
  description?: string;
  projectId: string;
  assigneeId?: string;
  dueDate?: string;
}) {
  return prisma.task.create({
    data: {
      title: data.title,
      description: data.description,
      projectId: data.projectId,
      assigneeId: data.assigneeId,
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
    },
  });
}

export async function updateTask(id: string, data: any) {
  try {
    return await prisma.task.update({
      where: { id },
      data,
    });
  } catch (error) {
    // Prisma throws when record doesn't exist
    return null;
  }
}

export async function deleteTask(id: string) {
  try {
    await prisma.task.delete({ where: { id } });
    return true;
  } catch {
    return false;
  }
}
