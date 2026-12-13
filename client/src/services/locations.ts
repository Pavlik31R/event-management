import { createCrudService } from './crud';
import type { Location, LocationListParams, LocationPayload } from '@/types';

export const locationsService = createCrudService<Location, LocationPayload, LocationListParams>(
  '/locations'
);
