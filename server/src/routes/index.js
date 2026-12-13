import { Router } from 'express';
import authRoutes from './authRoutes.js';
import fileRoutes from './fileRoutes.js';
import { resourceRouter } from './resourceRouter.js';
import * as ctrl from '../controllers/index.js';
import * as schemas from '../validators/schemas.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { listQuery, notificationQuery, broadcastBody, idParams } from '../validators/schemas.js';
import { ensureCapacity } from '../middleware/capacity.js';
import * as notifications from '../controllers/notificationController.js';
import * as stats from '../controllers/statsController.js';
import { ownerOnly, forceOwnField, stripField, scopeListToUser, cancelOnly } from '../middleware/ownership.js';

const admin = [authenticate, authorize('ADMIN')];
const staff = [authenticate, authorize('ADMIN', 'MODERATOR')];
const adminOnly = { before: admin };

const router = Router();
router.get('/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

router.use('/auth', authRoutes);
router.use('/files', fileRoutes);

// Користувачі: лише ADMIN
router.use('/users', resourceRouter(ctrl.userController, schemas.user, {
  list: adminOnly, get: adminOnly, create: adminOnly, update: adminOnly, remove: adminOnly,
}));

// Локації та теги: читання — всім, зміни — ADMIN/MODERATOR, видалення — ADMIN
const publicRead = { list: {}, get: {} };
const staffWrite = { create: { before: staff }, update: { before: staff }, remove: adminOnly };
router.use('/locations', resourceRouter(ctrl.locationController, schemas.location, { ...publicRead, ...staffWrite }));
router.use('/tags', resourceRouter(ctrl.tagController, schemas.tag, { ...publicRead, ...staffWrite }));

// Сповіщення поточного користувача
const notificationRouter = Router();
notificationRouter.use(authenticate);
notificationRouter.get('/', validate({ query: notificationQuery }), notifications.list);
notificationRouter.get('/unread-count', notifications.unreadCount);
notificationRouter.post('/read-all', notifications.readAll);
notificationRouter.post('/broadcast', authorize('ADMIN'), validate({ body: broadcastBody }), notifications.broadcast);
notificationRouter.patch('/:id/read', validate({ params: idParams }), notifications.markRead);
notificationRouter.delete('/:id', validate({ params: idParams }), notifications.remove);
router.use('/notifications', notificationRouter);

router.get('/presence', authenticate, stats.presence);
router.get('/stats/overview', ...staff, stats.overview);
router.get('/events/:id/availability', validate({ params: idParams }), stats.availability);

// Події: ADMIN/MODERATOR створюють, змінює та видаляє лише організатор або ADMIN
router.use('/events', resourceRouter(ctrl.eventController, schemas.event, {
  ...publicRead,
  create: { before: staff, after: [forceOwnField('organizerId')] },
  update: { before: staff, after: [ownerOnly('event', 'organizerId'), stripField('organizerId')] },
  remove: { before: staff, after: [ownerOnly('event', 'organizerId')] },
}));

// Квитки: користувач працює лише зі своїми, ADMIN — з усіма
const authed = [authenticate];
router.use('/tickets', resourceRouter(ctrl.ticketController, schemas.ticket, {
  list: { before: authed, after: [scopeListToUser('userId')] },
  get: { before: authed, after: [ownerOnly('ticket', 'userId')] },
  create: { before: authed, after: [forceOwnField('userId'), ensureCapacity] },
  update: { before: authed, after: [ownerOnly('ticket', 'userId'), cancelOnly] },
  remove: { before: authed, after: [ownerOnly('ticket', 'userId')] },
}));

// Журнал дій: лише ADMIN, лише читання
router.get('/audit-logs', ...admin, validate({ query: listQuery }), ctrl.auditLogController.list);

export default router;
