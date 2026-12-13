import { z } from 'zod';
import { optionalString } from './helpers';

const password = z.string().min(8, { error: 'Пароль має містити мінімум 8 символів' });

/**
 * Схема форми користувача. При створенні пароль обов'язковий, при редагуванні порожній пароль
 * означає «не змінювати». Тип результату в обох випадках однаковий.
 */
export const makeUserSchema = (requirePassword: boolean) =>
  z
    .object({
      name: z.string().trim().min(2, { error: "Ім'я має містити мінімум 2 символи" }).max(100),
      email: z.email({ error: 'Невірний формат email' }),
      role: z.enum(['USER', 'MODERATOR', 'ADMIN'], { error: 'Оберіть роль' }),
      password: optionalString(password),
    })
    .superRefine((data, ctx) => {
      if (requirePassword && !data.password) {
        ctx.addIssue({ code: 'custom', path: ['password'], message: 'Вкажіть пароль' });
      }
    });

export type UserFormInput = z.input<ReturnType<typeof makeUserSchema>>;
export type UserFormData = z.output<ReturnType<typeof makeUserSchema>>;
