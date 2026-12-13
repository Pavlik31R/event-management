import { z } from 'zod';
import { optionalNumber } from './helpers';

// <input type="datetime-local"> дає рядок на кшталт 2027-03-10T10:00 (локальний час)
const dateTime = (message: string) =>
  z
    .string()
    .min(1, { error: message })
    .refine((v) => !Number.isNaN(Date.parse(v)), { error: 'Некоректна дата' })
    .transform((v) => new Date(v).toISOString());

export const eventSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, { error: 'Назва має містити мінімум 3 символи' })
      .max(200, { error: 'Назва занадто довга' }),
    // Порожній опис зберігаємо як null, щоб його можна було очистити при редагуванні
    description: z
      .string()
      .trim()
      .max(5000, { error: 'Опис занадто довгий' })
      .transform((v) => (v === '' ? null : v)),
    startsAt: dateTime('Вкажіть дату й час початку'),
    endsAt: dateTime('Вкажіть дату й час завершення'),
    price: optionalNumber(
      z.coerce
        .number({ error: 'Вкажіть число' })
        .min(0, { error: 'Ціна не може бути від\u2019ємною' })
    ),
    locationId: z.coerce
      .number({ error: 'Оберіть локацію' })
      .int()
      .positive({ error: 'Оберіть локацію' }),
    tagIds: z.array(z.number()),
  })
  .refine((data) => data.endsAt > data.startsAt, {
    error: 'Завершення має бути пізніше за початок',
    path: ['endsAt'],
  });

/** Що вводить користувач (рядки з полів) */
export type EventFormInput = z.input<typeof eventSchema>;
/** Що отримує обробник після валідації та перетворень */
export type EventFormData = z.output<typeof eventSchema>;
