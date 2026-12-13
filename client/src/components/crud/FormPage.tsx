import type { ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router';
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query';
import ErrorMessage from '@/components/common/ErrorMessage';
import Loading from '@/components/common/Loading';
import PageHeader from '@/components/common/PageHeader';
import ForbiddenPage from '@/pages/ForbiddenPage';

interface ResourceHooks<T, P> {
  useOne: (id: number | undefined) => UseQueryResult<T>;
  useCreate: () => UseMutationResult<T, Error, P>;
  useUpdate: () => UseMutationResult<T, Error, { id: number; payload: Partial<P> }>;
}

interface FormPageProps<T extends { id: number }, P> {
  resource: ResourceHooks<T, P>;
  listPath: string;
  listLabel: string;
  /** Назва сутності для заголовків: «подію», «локацію» … */
  entityName: string;
  entityTitle: (entity: T) => string;
  canEdit?: (entity: T) => boolean;
  children: (ctx: {
    entity: T | undefined;
    submit: (payload: P) => Promise<void>;
    onCancel: () => void;
  }) => ReactNode;
}

/**
 * Спільна сторінка створення/редагування. Якщо в адресі є :id — завантажує запис і зберігає зміни,
 * інакше створює новий. Помилки сервера повторно викидаються, щоб форма могла показати їх біля полів.
 */
export default function FormPage<T extends { id: number }, P>({
  resource,
  listPath,
  listLabel,
  entityName,
  entityTitle,
  canEdit,
  children,
}: FormPageProps<T, P>) {
  const { id } = useParams();
  const navigate = useNavigate();
  const numericId = id === undefined ? undefined : Number(id);
  const isEdit = numericId !== undefined;

  const query = resource.useOne(numericId);
  const create = resource.useCreate();
  const update = resource.useUpdate();

  if (isEdit && query.isPending) return <Loading />;
  if (isEdit && query.isError) {
    return <ErrorMessage message={query.error.message} onRetry={() => void query.refetch()} />;
  }
  const entity = isEdit ? query.data : undefined;
  if (entity && canEdit && !canEdit(entity)) return <ForbiddenPage />;

  const submit = async (payload: P) => {
    if (isEdit) await update.mutateAsync({ id: numericId, payload });
    else await create.mutateAsync(payload);
    navigate(listPath);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title={entity ? `Редагування: ${entityTitle(entity)}` : `Нову ${entityName}`}
        breadcrumbs={[
          { label: 'Панель', to: '/dashboard' },
          { label: listLabel, to: listPath },
          { label: entity ? 'Редагування' : 'Створення' },
        ]}
      />
      <div className="rounded-lg border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
        {children({ entity, submit, onCancel: () => navigate(listPath) })}
      </div>
    </div>
  );
}
