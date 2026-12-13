import { AppError } from '../utils/AppError.js';
import { wrap, invalidate } from '../cache/index.js';

/**
 * Фабрика CRUD-контролерів (Express 5 сам передає помилки async-обробників в errorHandler).
 * searchFields — поля пошуку (?q=), filterFields — точна фільтрація, extraWhere(query) — складніші фільтри,
 * sortFields — білий список сортування, prepare — підготовка даних перед записом,
 * cache: { prefix, ttl } — кешування публічних списків, invalidates — додаткові префікси кешу для скидання при записі,
 * beforeRemove(record) — збирає контекст до видалення, onChange(action, record, req, ctx) — realtime-хук після запису.
 */
export const createController = ({
  model, label, searchFields = [], filterFields = [], sortFields = ['id'], extraWhere, prepare,
  cache, invalidates = [], beforeRemove, onChange,
}) => {
  const bust = () => invalidate(...(cache ? [cache.prefix] : []), ...invalidates);
  // Помилка в realtime-хуку не повинна ламати вже виконану операцію
  const afterWrite = async (action, record, req, ctx) => {
    await bust();
    try {
      await onChange?.(action, record, req, ctx);
    } catch (err) {
      console.error(`Хук ${label}/${action}:`, err);
    }
  };

  return {
    async list(req, res) {
      const run = async () => {
        const { page, limit, q, sortBy, order, ...rest } = req.parsedQuery;
        const where = { ...(extraWhere?.(rest) ?? {}) };
        for (const f of filterFields) if (rest[f] !== undefined) where[f] = rest[f];
        if (q && searchFields.length) {
          where.OR = searchFields.map((f) => ({ [f]: { contains: q, mode: 'insensitive' } }));
        }
        const orderBy = { [sortFields.includes(sortBy) ? sortBy : sortFields[0]]: order };
        const { items, total } = await model.findMany({ where, orderBy, skip: (page - 1) * limit, take: limit });
        const totalPages = Math.ceil(total / limit);
        return { data: items, pagination: { page, limit, total, totalPages, hasMore: page < totalPages } };
      };

      if (!cache) return res.json(await run());
      const { value, hit } = await wrap(cache.prefix, JSON.stringify(req.parsedQuery), cache.ttl, run);
      res.set('X-Cache', hit ? 'HIT' : 'MISS').json(value);
    },

    async getOne(req, res) {
      const item = await model.findById(req.params.id);
      if (!item) throw new AppError(404, `${label} з id=${req.params.id} не знайдено`);
      res.json({ data: item });
    },

    async create(req, res) {
      const data = prepare ? await prepare(req.body, false) : req.body;
      const record = await model.create(data);
      await afterWrite('created', record, req);
      res.status(201).json({ data: record });
    },

    async update(req, res) {
      if (!Object.keys(req.body).length) throw new AppError(400, 'Тіло запиту порожнє');
      const data = prepare ? await prepare(req.body, true) : req.body;
      const record = await model.update(req.params.id, data);
      await afterWrite('updated', record, req);
      res.json({ data: record });
    },

    async remove(req, res) {
      const record = onChange || beforeRemove ? await model.findById(req.params.id) : null;
      const ctx = record && beforeRemove ? await beforeRemove(record) : undefined;
      await model.remove(req.params.id);
      await afterWrite('deleted', record ?? { id: req.params.id }, req, ctx);
      res.status(204).end();
    },
  };
};
