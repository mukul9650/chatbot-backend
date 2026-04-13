import { PrismaClient } from '@prisma/client';
import { logger } from '@/utils/logger';

/**
 * Prisma Client Configuration
 *
 * Connection pool size is configured via DATABASE_URL:
 * - Add ?connection_limit=10 to DATABASE_URL to set pool size
 * - Default: Auto-calculated based on CPU cores (usually 29)
 *
 * Example DATABASE_URL:
 * postgresql://user:pass@host:5432/db?schema=public&connection_limit=10
 */
const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
});

// Handle graceful shutdown
const gracefulShutdown = async () => {
  logger.info('Shutting down database connection...');
  await prisma.$disconnect();
  process.exit(0);
};

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

// Test database connection
prisma.$connect().catch(error => {
  logger.error('Failed to connect to database:', error);
  process.exit(1);
});

export default prisma;
