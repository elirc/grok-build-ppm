import { prisma } from '../lib/prisma';

export function getAllProjects(portfolioId?: string) {
  return prisma.project.findMany({
    where: portfolioId ? { portfolioId } : undefined,
    orderBy: { createdAt: 'desc' },
  });
}

export function createProject(data: { name: string; description?: string | null; portfolioId: string }) {
  return prisma.project.create({
    data: {
      name: data.name.trim(),
      description: data.description ?? null,
      portfolioId: data.portfolioId,
    },
  });
}
