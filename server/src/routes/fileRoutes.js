import { Router } from 'express';
import { uploadFile, uploadFiles, listFiles, getFile, updateFile, deleteFile } from '../controllers/fileController.js';
import { authenticate } from '../middleware/auth.js';
import { upload, uploadMany } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { idParams, listQuery } from '../validators/schemas.js';

const router = Router();
const id = validate({ params: idParams });

/**
 * @swagger
 * /api/files:
 *   get:
 *     summary: Список власних файлів (адміністратор бачить усі)
 *     tags: [Files]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 10, maximum: 100 } }
 *     responses:
 *       200: { description: Список файлів із пагінацією }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.get('/', authenticate, validate({ query: listQuery }), listFiles);

/**
 * @swagger
 * /api/files/upload:
 *   post:
 *     summary: Завантаження одного файлу (jpeg, png, gif, pdf; до 5 МБ)
 *     tags: [Files]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file: { type: string, format: binary }
 *     responses:
 *       201: { description: Файл завантажено }
 *       400: { description: Файл не надано, невірний тип/вміст або завеликий }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.post('/upload', authenticate, upload.single('file'), uploadFile);

/**
 * @swagger
 * /api/files/upload-many:
 *   post:
 *     summary: Завантаження кількох файлів (до 5 за раз)
 *     tags: [Files]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               files: { type: array, items: { type: string, format: binary } }
 *     responses:
 *       201: { description: Файли завантажено }
 *       400: { description: Помилка валідації файлів }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.post('/upload-many', authenticate, uploadMany.array('files', 5), uploadFiles);

/**
 * @swagger
 * /api/files/{id}:
 *   get:
 *     summary: Отримання файлу за ID
 *     tags: [Files]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: Вміст файлу }
 *       404: { description: Файл не знайдено }
 *   put:
 *     summary: Заміна файлу новим (власник або ADMIN)
 *     tags: [Files]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file: { type: string, format: binary }
 *     responses:
 *       200: { description: Файл оновлено }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { description: Файл не знайдено }
 *   delete:
 *     summary: Видалення файлу (власник або ADMIN)
 *     tags: [Files]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: Файл видалено }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { description: Файл не знайдено }
 */
router.get('/:id', id, getFile);
router.put('/:id', authenticate, id, upload.single('file'), updateFile);
router.delete('/:id', authenticate, id, deleteFile);

export default router;
