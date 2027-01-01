import { PrismaClient } from '@prisma/client';
import { PrismaNeon } from '@prisma/adapter-neon';

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (connectionString) {
    const adapter = new PrismaNeon({ connectionString });
    return new PrismaClient({
      adapter,
      log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
    });
  }
  return new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export async function connectDB(): Promise<PrismaClient> {
  return prisma;
}

export async function waitForSeed(): Promise<void> {
  return;
}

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
