import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

/**
 * Legacy compatibility helper (PostgreSQL connections are managed by Prisma's pool).
 */
export async function connectDB(): Promise<PrismaClient> {
  return prisma;
}

/**
 * Legacy compatibility helper (no-op for PostgreSQL).
 */
export async function waitForSeed(): Promise<void> {
  return;
}

/**
 * Recursively serializes Dates to ISO strings for Next.js Server -> Client Component props
 * and JSON API responses (Web & Mobile).
 */
export function toDoc<T = Record<string, unknown>>(data: unknown): T {
  if (Array.isArray(data)) {
    return data.map((item) => toDoc(item)) as T;
  }

  if (data instanceof Date) {
    return data.toISOString() as unknown as T;
  }

  if (data !== null && data !== undefined && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
      result[key] = toDoc(value);
    }
    return result as T;
  }

  return data as T;
}

export default prisma;
