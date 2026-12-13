import fs from 'node:fs/promises';
import path from 'node:path';
import { prisma } from '../db.js';
import { AppError } from '../utils/AppError.js';

// «Магічні байти»: перевірка реального вмісту, а не лише MIME-типу від клієнта
const SIGNATURES = {
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [0x89, 0x50, 0x4e, 0x47],
  'image/gif': [0x47, 0x49, 0x46, 0x38],
  'application/pdf': [0x25, 0x50, 0x44, 0x46],
};

async function hasValidSignature(file) {
  const handle = await fs.open(file.path, 'r');
  try {
    const buf = Buffer.alloc(8);
    await handle.read(buf, 0, 8, 0);
    return SIGNATURES[file.mimetype].every((byte, i) => buf[i] === byte);
  } finally {
    await handle.close();
  }
}

const removeFromDisk = (files) => Promise.all(files.map((f) => fs.unlink(f.path).catch(() => {})));

async function assertValid(files) {
  for (const f of files) {
    if (!(await hasValidSignature(f))) {
      await removeFromDisk(files);
      throw new AppError(400, `Вміст файлу "${f.originalname}" не відповідає його типу`);
    }
  }
}

const toData = (f, userId) => ({
  filename: f.filename, originalName: f.originalname, mimetype: f.mimetype, size: f.size, path: f.path, uploadedBy: userId,
});

async function findOwned(req) {
  const file = await prisma.file.findUnique({ where: { id: req.params.id } });
  if (!file) throw new AppError(404, 'Файл не знайдено');
  if (file.uploadedBy !== req.user.userId && req.user.role !== 'ADMIN') {
    throw new AppError(403, 'Ви не маєте прав на цей файл');
  }
  return file;
}

export async function uploadFile(req, res) {
  if (!req.file) throw new AppError(400, 'Файл не надано (поле "file")');
  await assertValid([req.file]);
  try {
    const file = await prisma.file.create({ data: toData(req.file, req.user.userId) });
    res.status(201).json({ message: 'Файл успішно завантажено', file });
  } catch (error) {
    await removeFromDisk([req.file]); // не залишаємо «осиротілий» файл на диску
    throw error;
  }
}

export async function uploadFiles(req, res) {
  if (!req.files?.length) throw new AppError(400, 'Файли не надано (поле "files")');
  await assertValid(req.files);
  try {
    const files = await prisma.$transaction(req.files.map((f) => prisma.file.create({ data: toData(f, req.user.userId) })));
    res.status(201).json({ message: 'Файли успішно завантажено', files });
  } catch (error) {
    await removeFromDisk(req.files);
    throw error;
  }
}

export async function listFiles(req, res) {
  const { page, limit } = req.parsedQuery;
  const where = req.user.role === 'ADMIN' ? {} : { uploadedBy: req.user.userId };
  const [data, total] = await Promise.all([
    prisma.file.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { id: 'desc' } }),
    prisma.file.count({ where }),
  ]);
  const totalPages = Math.ceil(total / limit);
  res.json({ data, pagination: { page, limit, total, totalPages, hasMore: page < totalPages } });
}

export async function getFile(req, res) {
  const file = await prisma.file.findUnique({ where: { id: req.params.id } });
  if (!file) throw new AppError(404, 'Файл не знайдено');
  // helmet за замовчуванням ставить Cross-Origin-Resource-Policy: same-origin, і браузер не показує такий файл
  // у <img> на іншій адресі (клієнт на :5173, API на :3000). Файли публічні, тому дозволяємо вбудовування.
  res.set('Cross-Origin-Resource-Policy', 'cross-origin');
  res.type(file.mimetype).sendFile(path.resolve(file.path));
}

// Оновлення = заміна вмісту файлу новим
export async function updateFile(req, res) {
  const old = await findOwned(req);
  if (!req.file) throw new AppError(400, 'Файл не надано (поле "file")');
  await assertValid([req.file]);
  try {
    const file = await prisma.file.update({ where: { id: old.id }, data: toData(req.file, old.uploadedBy) });
    await fs.unlink(old.path).catch(() => {});
    res.json({ message: 'Файл оновлено', file });
  } catch (error) {
    await removeFromDisk([req.file]);
    throw error;
  }
}

export async function deleteFile(req, res) {
  const file = await findOwned(req);
  await prisma.file.delete({ where: { id: file.id } });
  await fs.unlink(file.path).catch(() => {});
  res.json({ message: 'Файл успішно видалено' });
}
