import { ZodError } from 'zod';
import { Prisma } from '../generated/prisma/client.ts';
import { AppError } from '../utils/AppError.js';
import { config } from '../config/index.js';

export const notFound = (req, res, next) =>
  next(new AppError(404, `Маршрут ${req.method} ${req.originalUrl} не знайдено`));

export const errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || 'Внутрішня помилка сервера';
  let details = err.details;

  if (err instanceof ZodError) {
    status = 400;
    message = 'Помилка валідації';
    details = err.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Некоректний JSON';
  } else if (err.name === 'MulterError') {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'Файл занадто великий' : `Помилка завантаження файлу (${err.code})`;
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') { status = 409; message = 'Запис з таким значенням вже існує'; }
    else if (err.code === 'P2025') { status = 404; message = 'Запис не знайдено'; }
    else if (err.code === 'P2003') { status = 409; message = "Порушено зв'язок з іншою сутністю"; }
  }

  if (status >= 500) {
    console.error(err);
    message = 'Внутрішня помилка сервера';
  }
  res.status(status).json({
    error: message,
    ...(details && { details }),
    ...(config.env === 'development' && status >= 500 && { stack: err.stack }),
  });
};
