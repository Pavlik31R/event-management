import { getAvailability } from '../services/availability.js';
import { AppError } from '../utils/AppError.js';

// Не дозволяє зареєструватися на подію, де немає вільних місць
export async function ensureCapacity(req, res, next) {
  const availability = await getAvailability(req.body.eventId);
  if (!availability) throw new AppError(404, 'Подію не знайдено');
  if (availability.available <= 0) throw new AppError(409, 'Вільних місць немає');
  next();
}
