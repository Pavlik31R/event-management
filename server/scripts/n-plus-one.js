// Демонстрація N+1: node --env-file=.env scripts/n-plus-one.js
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.ts';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  log: [{ emit: 'event', level: 'query' }],
});
let queries = 0;
prisma.$on('query', () => queries++);

async function measure(label, fn) {
  queries = 0;
  const start = performance.now();
  await fn();
  console.log(`${label.padEnd(34)} запитів: ${String(queries).padStart(3)}   ${(performance.now() - start).toFixed(0).padStart(4)} мс`);
}
const take = 100;

await prisma.event.findMany({ take: 1 }); // прогрів з'єднання

await measure('N+1 (цикл з окремими запитами)', async () => {
  const events = await prisma.event.findMany({ take });
  for (const e of events) {
    e.location = await prisma.location.findUnique({ where: { id: e.locationId } });
    e.organizer = await prisma.user.findUnique({ where: { id: e.organizerId }, select: { id: true, name: true } });
  }
});
await measure('include (eager loading)', () =>
  prisma.event.findMany({ take, include: { location: true, organizer: { select: { id: true, name: true } } } }));
await measure("include + relationLoadStrategy:'join'", () =>
  prisma.event.findMany({ take, relationLoadStrategy: 'join', include: { location: true, organizer: { select: { id: true, name: true } } } }));

await prisma.$disconnect();
