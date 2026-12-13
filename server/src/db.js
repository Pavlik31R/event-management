import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.ts';

// Розмір пулу з'єднань налаштовується DB_POOL_MAX (на безкоштовних БД ліміт з'єднань малий)
const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
  max: Number(process.env.DB_POOL_MAX) || 10,
});

// SLOW_QUERY_MS=100 — вмикає журнал запитів повільніших за вказаний поріг (для пошуку кандидатів на оптимізацію)
const slowMs = Number(process.env.SLOW_QUERY_MS) || 0;

export const prisma = new PrismaClient({
  adapter,
  ...(slowMs && { log: [{ emit: 'event', level: 'query' }] }),
});

if (slowMs) {
  prisma.$on('query', (e) => {
    if (e.duration >= slowMs) console.warn(`[slow query ${e.duration}ms] ${e.query}`);
  });
}
