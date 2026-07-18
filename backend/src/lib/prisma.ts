// =============================================================================
// PRISMA CLIENT SINGLETON
// =============================================================================
//
// Best practice: Create the Prisma client once and reuse it.
// In development, we attach it to global to avoid exhausting connections
// during hot reloads (common gotcha with ts-node-dev).
//
// In production this is simpler because the process doesn't restart constantly.
//
// Why not create new PrismaClient() everywhere?
// - Each instance opens its own connection pool.
// - This leads to "too many connections" errors very quickly.
// - Centralizing it makes connection management and logging easier.
//
// Mid-level note: In very large systems you might use dependency injection
// (e.g., via Awilix or NestJS) instead of a global module. For this project
// a singleton module is the right balance of simplicity and correctness.
// =============================================================================

import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
