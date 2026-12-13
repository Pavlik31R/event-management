import { createCrudService } from './crud';
import type { User, UserListParams, UserPayload } from '@/types';

export const usersService = createCrudService<User, UserPayload, UserListParams>('/users');
