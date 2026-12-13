import { prisma } from '../db.js';

// Фабрика моделей: обгортка над Prisma-делегатом з єдиним набором CRUD-методів
export const createModel = (name, { include, select } = {}) => {
  const opts = select ? { select } : include ? { include } : {};
  const db = prisma[name];
  return {
    async findMany({ where, orderBy, skip, take }) {
      const [items, total] = await Promise.all([
        db.findMany({ where, orderBy, skip, take, ...opts }),
        db.count({ where }),
      ]);
      return { items, total };
    },
    findById: (id) => db.findUnique({ where: { id }, ...opts }),
    create: (data) => db.create({ data, ...opts }),
    update: (id, data) => db.update({ where: { id }, data, ...opts }),
    remove: (id) => db.delete({ where: { id } }),
  };
};
