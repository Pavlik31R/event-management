import { Router } from 'express';
import { register, login, refresh, logout, me, changePassword } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { auth } from '../validators/schemas.js';

const router = Router();

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Реєстрація нового користувача (роль USER)
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password, name]
 *             properties:
 *               email: { type: string, format: email, example: anna@example.com }
 *               password: { type: string, minLength: 8, example: secret123 }
 *               name: { type: string, example: Anna }
 *     responses:
 *       201: { description: Користувача зареєстровано, повертає user і tokens }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       409: { description: Користувач з таким email вже існує }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 */
router.post('/register', validate({ body: auth.register }), register);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Вхід користувача
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string }
 *     responses:
 *       200: { description: Успішний вхід (accessToken + refreshToken) }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { description: Невірний email або пароль }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 */
router.post('/login', validate({ body: auth.login }), login);

/**
 * @swagger
 * /api/auth/refresh:
 *   post:
 *     summary: Оновлення пари токенів (ротація refresh токена)
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [refreshToken]
 *             properties:
 *               refreshToken: { type: string }
 *     responses:
 *       200: { description: Видано нову пару токенів, старий refresh відкликано }
 *       401: { description: Недійсний, прострочений або відкликаний токен }
 */
router.post('/refresh', validate({ body: auth.refresh }), refresh);

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Вихід (відкликання refresh токена)
 *     tags: [Authentication]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               refreshToken: { type: string }
 *     responses:
 *       204: { description: Токен відкликано }
 */
router.post('/logout', validate({ body: auth.logout }), logout);

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Профіль поточного користувача
 *     tags: [Authentication]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Дані користувача }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.get('/me', authenticate, me);

/**
 * @swagger
 * /api/auth/change-password:
 *   post:
 *     summary: Зміна пароля (усі refresh токени відкликаються)
 *     tags: [Authentication]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword]
 *             properties:
 *               currentPassword: { type: string }
 *               newPassword: { type: string, minLength: 8 }
 *     responses:
 *       200: { description: Пароль змінено }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { description: Поточний пароль невірний або немає токена }
 */
router.post('/change-password', authenticate, validate({ body: auth.changePassword }), changePassword);

export default router;
