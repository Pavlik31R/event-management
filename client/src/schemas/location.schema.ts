import { z } from 'zod';

export const locationSchema = z.object({
  name: z.string().trim().min(2, { error: 'Назва має містити мінімум 2 символи' }).max(150),
  address: z.string().trim().min(3, { error: 'Вкажіть адресу' }).max(255),
  city: z.string().trim().min(2, { error: 'Вкажіть місто' }).max(100),
  capacity: z.coerce
    .number({ error: 'Вкажіть число' })
    .int({ error: 'Місткість має бути цілим числом' })
    .positive({ error: 'Місткість має бути додатною' }),
});

export type LocationFormInput = z.input<typeof locationSchema>;
export type LocationFormData = z.output<typeof locationSchema>;
