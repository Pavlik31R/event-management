import { createCrudService } from './crud';
import type { Tag, TagPayload } from '@/types';

export const tagsService = createCrudService<Tag, TagPayload>('/tags');
