import api from './api';
import { createCrudService } from './crud';
import type { Availability, Event, EventListParams, EventPayload, ItemResponse } from '@/types';

export const eventsService = {
  ...createCrudService<Event, EventPayload, EventListParams>('/events'),

  /** Вільні місця на подію */
  async availability(id: number, signal?: AbortSignal) {
    const { data } = await api.get<ItemResponse<Availability>>(`/events/${id}/availability`, {
      signal,
    });
    return data.data;
  },
};
