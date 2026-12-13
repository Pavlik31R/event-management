import ResourceListPage from '@/components/crud/ResourceListPage';
import RowActions from '@/components/crud/RowActions';
import Badge from '@/components/common/Badge';
import { tags } from '@/queries';
import { selectUser, useAuthStore } from '@/stores/authStore';
import type { ListParams, Tag } from '@/types';

const DEFAULT_SORT = { sortBy: 'name', order: 'asc' } as const;

export default function TagsListPage() {
  const user = useAuthStore(selectUser);
  return (
    <ResourceListPage<Tag, ListParams>
      title="Теги"
      createTo="/tags/new"
      createLabel="Додати тег"
      useList={tags.useList}
      useRemove={tags.useRemove}
      defaultSort={DEFAULT_SORT}
      searchPlaceholder="Пошук тегів…"
      deleteTitle="Видалити тег?"
      deleteMessage={(t) => `Тег «#${t.name}» буде видалено з усіх подій.`}
      columns={({ onDelete }) => [
        { key: 'id', header: 'ID', sortKey: 'id', render: (t) => t.id },
        {
          key: 'name',
          header: 'Назва',
          sortKey: 'name',
          render: (t) => <Badge variant="primary">#{t.name}</Badge>,
        },
        {
          key: 'actions',
          header: '',
          render: (t) => (
            <RowActions
              editTo={`/tags/${t.id}/edit`}
              {...(user?.role === 'ADMIN' && { onDelete: () => onDelete(t) })}
            />
          ),
        },
      ]}
    />
  );
}
