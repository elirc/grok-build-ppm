// =============================================================================
// PORTFOLIO SERVICE (Skeleton)
// =============================================================================

import { prisma } from '../lib/prisma';

export async function getAllPortfolios() {
  return prisma.portfolio.findMany({
    orderBy: { createdAt: 'desc' },
  });
}

export async function createPortfolio(data: { name: string; description?: string | null; organizationId: string }) {
  return prisma.portfolio.create({
    data: {
      name: data.name.trim(),
      description: data.description ?? null,
      organizationId: data.organizationId,
    },
  });
}
