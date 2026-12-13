import ResourceListPage from '@/components/crud/ResourceListPage';
import RowActions from '@/components/crud/RowActions';
import { locations } from '@/queries';
import { selectUser, useAuthStore } from '@/stores/authStore';
import type { Location, LocationListParams } from '@/types';

const DEFAULT_SORT = { sortBy: 'name', order: 'asc' } as const;

export default function LocationsListPage() {
  const user = useAuthStore(selectUser);
  return (
    <ResourceListPage<Location, LocationListParams>
      title="Локації"
      createTo="/locations/new"
      createLabel="Додати локацію"
      useList={locations.useList}
      useRemove={locations.useRemove}
      defaultSort={DEFAULT_SORT}
      searchPlaceholder="Пошук за назвою чи адресою…"
      deleteTitle="Видалити локацію?"
      deleteMessage={(l) =>
        `Локацію «${l.name}» буде видалено. Якщо в ній є події, видалення неможливе.`
      }
      columns={({ onDelete }) => [
        {
          key: 'name',
          header: 'Назва',
          sortKey: 'name',
          render: (l) => <span className="font-medium">{l.name}</span>,
        },
        { key: 'address', header: 'Адреса', render: (l) => l.address },
        { key: 'city', header: 'Місто', render: (l) => l.city },
        { key: 'capacity', header: 'Місткість', sortKey: 'capacity', render: (l) => l.capacity },
        {
          key: 'actions',
          header: '',
          render: (l) => (
            <RowActions
              editTo={`/locations/${l.id}/edit`}
              {...(user?.role === 'ADMIN' && { onDelete: () => onDelete(l) })}
            />
          ),
        },
      ]}
    />
  );
}
