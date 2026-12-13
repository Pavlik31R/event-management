import ResourceListPage from '@/components/crud/ResourceListPage';
import RowActions from '@/components/crud/RowActions';
import OnlineIndicator from '@/components/common/OnlineIndicator';
import Select from '@/components/common/Select';
import { RoleBadge } from '@/components/common/StatusBadge';
import { users } from '@/queries';
import { selectUser, useAuthStore } from '@/stores/authStore';
import type { Role, User, UserListParams } from '@/types';
import { formatDate } from '@/utils';

const DEFAULT_SORT = { sortBy: 'createdAt', order: 'desc' } as const;
const EXTRA_DEFAULTS = { role: '' };

export default function UsersListPage() {
  const me = useAuthStore(selectUser);
  return (
    <ResourceListPage<User, UserListParams>
      title="Користувачі"
      createTo="/users/new"
      createLabel="Додати користувача"
      useList={users.useList}
      useRemove={users.useRemove}
      defaultSort={DEFAULT_SORT}
      extraDefaults={EXTRA_DEFAULTS}
      buildParams={(state) => (state.role ? { role: state.role as Role } : {})}
      searchPlaceholder="Пошук за ім'ям чи email…"
      filters={({ state, update }) => (
        <Select
          aria-label="Роль"
          value={state.role ?? ''}
          onChange={(e) => update({ role: e.target.value })}
        >
          <option value="">Усі ролі</option>
          <option value="USER">Користувачі</option>
          <option value="MODERATOR">Модератори</option>
          <option value="ADMIN">Адміністратори</option>
        </Select>
      )}
      deleteTitle="Видалити користувача?"
      deleteMessage={(u) =>
        `Користувача ${u.name} (${u.email}) буде видалено разом з його квитками й файлами.`
      }
      columns={({ onDelete }) => [
        {
          key: 'name',
          header: "Ім'я",
          sortKey: 'name',
          render: (u) => <span className="font-medium">{u.name}</span>,
        },
        { key: 'email', header: 'Email', render: (u) => u.email },
        {
          key: 'online',
          header: 'Статус',
          render: (u) => <OnlineIndicator userId={u.id} showLabel />,
        },
        { key: 'role', header: 'Роль', render: (u) => <RoleBadge role={u.role} /> },
        {
          key: 'createdAt',
          header: 'Реєстрація',
          sortKey: 'createdAt',
          render: (u) => formatDate(u.createdAt),
        },
        {
          key: 'actions',
          header: '',
          render: (u) => (
            <RowActions
              editTo={`/users/${u.id}/edit`}
              onDelete={() => onDelete(u)}
              deleteDisabled={u.id === me?.id} // себе видалити не можна
            />
          ),
        },
      ]}
    />
  );
}
