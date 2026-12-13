import { prisma } from '../src/db.js';
import { hashPassword } from '../src/utils/password.js';

const password = await hashPassword('password123');
const upsertUser = (email, name, role) =>
  prisma.user.upsert({ where: { email }, update: {}, create: { email, name, role, password } });

const admin = await upsertUser('admin@example.com', 'Admin', 'ADMIN');
const moderator = await upsertUser('moderator@example.com', 'Moderator', 'MODERATOR');
const user = await upsertUser('user@example.com', 'User', 'USER');

const location = await prisma.location.create({
  data: { name: 'Конференц-зал', address: 'вул. Волі, 1', city: 'Луцьк', capacity: 150 },
});
const event = await prisma.event.create({
  data: {
    title: 'Node.js Meetup', description: 'Зустріч backend-розробників',
    startsAt: new Date('2026-12-20T18:00:00Z'), endsAt: new Date('2026-12-20T21:00:00Z'), price: 100,
    organizerId: moderator.id, locationId: location.id,
    tags: { connectOrCreate: ['it', 'backend'].map((name) => ({ where: { name }, create: { name } })) },
  },
});
await prisma.ticket.create({ data: { eventId: event.id, userId: user.id } });

console.log('Seed виконано. Паролі: password123', { admin: admin.email, moderator: moderator.email, user: user.email });
await prisma.$disconnect();
