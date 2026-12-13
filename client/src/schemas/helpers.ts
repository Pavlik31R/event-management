import { z } from 'zod';

// Порожнє поле <input> завжди дає '', а не undefined: перед перевіркою числа перетворюємо '' на undefined
export const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);

export const optionalNumber = (schema: z.ZodType<number>) =>
  z.preprocess(emptyToUndefined, schema.optional());

export const optionalString = (schema: z.ZodType<string>) =>
  z.preprocess(emptyToUndefined, schema.optional());
