import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { createResource } from './createResource';
import { eventsService } from '@/services/events';
import { locationsService } from '@/services/locations';
import { tagsService } from '@/services/tags';
import { ticketsService } from '@/services/tickets';
import { usersService } from '@/services/users';
import { statsService } from '@/services/stats';
import { getErrorMessage } from '@/services/errors';

// Зміна довідників, квитків чи подій впливає на пов'язані кеші, тому вони інвалідуються разом
export const events = createResource(
  'events',
  eventsService,
  {
    created: 'Подію створено',
    updated: 'Подію оновлено',
    deleted: 'Подію видалено',
  },
  [['stats'], ['tickets']]
);

export const locations = createResource(
  'locations',
  locationsService,
  {
    created: 'Локацію створено',
    updated: 'Локацію оновлено',
    deleted: 'Локацію видалено',
  },
  [['events']]
);

export const tags = createResource(
  'tags',
  tagsService,
  {
    created: 'Тег створено',
    updated: 'Тег оновлено',
    deleted: 'Тег видалено',
  },
  [['events']]
);

export const users = createResource(
  'users',
  usersService,
  {
    created: 'Користувача створено',
    updated: 'Користувача оновлено',
    deleted: 'Користувача видалено',
  },
  [['stats']]
);

export const tickets = createResource(
  'tickets',
  ticketsService,
  {
    created: 'Ви зареєструвалися на подію',
    updated: 'Квиток оновлено',
    deleted: 'Квиток видалено',
  },
  [['events'], ['stats']]
);

/** Вільні місця на подію (оновлюються після реєстрації або скасування) */
export function useAvailability(eventId: number | undefined) {
  return useQuery({
    queryKey: ['events', 'availability', eventId ?? 0],
    queryFn: ({ signal }) => eventsService.availability(eventId as number, signal),
    enabled: eventId !== undefined && !Number.isNaN(eventId),
  });
}

/** Скасування власного квитка */
export function useCancelTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => ticketsService.cancel(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['tickets'] }),
        queryClient.invalidateQueries({ queryKey: ['events'] }),
      ]);
      toast.success('Реєстрацію скасовано');
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Не вдалося скасувати реєстрацію')),
  });
}

export function useStatsOverview(enabled: boolean) {
  return useQuery({
    queryKey: ['stats', 'overview'],
    queryFn: ({ signal }) => statsService.overview(signal),
    enabled,
  });
}
