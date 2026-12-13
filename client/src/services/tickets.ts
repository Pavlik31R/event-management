import { createCrudService } from './crud';
import type { TicketListParams, TicketPayload, TicketWithRelations } from '@/types';

const crud = createCrudService<TicketWithRelations, TicketPayload, TicketListParams>('/tickets');

export const ticketsService = {
  ...crud,
  /** Звичайний користувач може лише скасувати власний квиток */
  cancel: (id: number) => crud.update(id, { status: 'CANCELLED' } as Partial<TicketPayload>),
};
