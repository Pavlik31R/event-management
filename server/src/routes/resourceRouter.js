import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { idParams, listQuery } from '../validators/schemas.js';

/**
 * Генерує RESTful маршрути ресурсу. Для кожної операції (list, get, create, update, remove)
 * можна задати middleware до валідації (before: автентифікація/ролі) та після (after: власність, scope).
 */
export function resourceRouter(ctrl, schemas, cfg = {}) {
  const op = (name, validation, handler) => {
    const { before = [], after = [] } = cfg[name] ?? {};
    return [...before, validate(validation), ...after, handler];
  };
  const r = Router();
  r.route('/')
    .get(...op('list', { query: listQuery }, ctrl.list))
    .post(...op('create', { body: schemas.create }, ctrl.create));
  r.route('/:id')
    .get(...op('get', { params: idParams }, ctrl.getOne))
    .put(...op('update', { params: idParams, body: schemas.update }, ctrl.update))
    .patch(...op('update', { params: idParams, body: schemas.update }, ctrl.update))
    .delete(...op('remove', { params: idParams }, ctrl.remove));
  return r;
}
