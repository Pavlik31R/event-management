import { prisma } from '../db.js';

// Логування змінюючих запитів (POST/PUT/PATCH/DELETE) у таблицю AuditLog разом із HTTP-статусом результату
export function auditLog(req, res, next) {
  if (req.method === 'GET' || req.method === 'OPTIONS' || req.method === 'HEAD') return next();
  res.on('finish', () => {
    const path = req.originalUrl.split('?')[0];
    prisma.auditLog
      .create({
        data: {
          userId: req.user?.userId ?? res.locals.auditUserId ?? null,
          action: `${req.method} ${path}`,
          entity: path.split('/')[2] ?? 'unknown',
          status: res.statusCode,
          ip: req.ip,
        },
      })
      .catch((err) => console.error('Не вдалося записати audit log:', err.message));
  });
  next();
}
