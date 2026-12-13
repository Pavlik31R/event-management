import { z } from 'zod';

export const tagSchema = z.object({
  name: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, { error: 'Назва має містити мінімум 2 символи' })
    .max(50, { error: 'Назва занадто довга' }),
});

export type TagFormData = z.infer<typeof tagSchema>;
