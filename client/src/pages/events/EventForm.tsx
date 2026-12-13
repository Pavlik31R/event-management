import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router';
import Loading from '@/components/common/Loading';
import FormActions from '@/components/crud/FormActions';
import FormField from '@/components/common/FormField';
import Input from '@/components/common/Input';
import Select from '@/components/common/Select';
import LazyRichTextEditor from '@/components/common/LazyRichTextEditor';
import ImageUploadField from '@/components/media/ImageUploadField';
import { locations, tags } from '@/queries';
import { eventSchema, type EventFormData, type EventFormInput } from '@/schemas/event.schema';
import { applyServerErrors } from '@/services/errors';
import { fileUrl, filesService } from '@/services/files';
import type { Event, EventPayload } from '@/types';
import { toDateTimeLocal } from '@/utils';

interface EventFormProps {
  event?: Event | undefined;
  onSubmit: (payload: EventPayload) => Promise<void>;
  onCancel: () => void;
}

const FIELDS = [
  'title',
  'description',
  'startsAt',
  'endsAt',
  'price',
  'locationId',
  'tagIds',
  'imageUrl',
];

export default function EventForm({ event, onSubmit, onCancel }: EventFormProps) {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageRemoved, setImageRemoved] = useState(false);
  const locationsQuery = locations.useList({ limit: 100, sortBy: 'name' });
  const tagsQuery = tags.useList({ limit: 100, sortBy: 'name' });

  // Три типи: вхід форми (рядки з полів), контекст (не використовується) і вихід після перетворень Zod
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<EventFormInput, unknown, EventFormData>({
    resolver: zodResolver(eventSchema),
    defaultValues: event
      ? {
          title: event.title,
          description: event.description ?? '',
          startsAt: toDateTimeLocal(event.startsAt),
          endsAt: toDateTimeLocal(event.endsAt),
          price: event.price,
          locationId: String(event.locationId),
          tagIds: event.tags.map((tag) => tag.id),
        }
      : {
          title: '',
          description: '',
          startsAt: '',
          endsAt: '',
          price: '',
          locationId: '',
          tagIds: [],
        },
  });

  const submit = handleSubmit(async (data) => {
    try {
      // Зображення завантажується на файловий сервіс (лабораторна 2), а в подію зберігається його адреса
      let imageUrl: string | null | undefined;
      if (imageFile) imageUrl = fileUrl((await filesService.upload(imageFile)).id);
      else if (imageRemoved) imageUrl = null;

      await onSubmit({
        title: data.title,
        description: data.description,
        startsAt: data.startsAt,
        endsAt: data.endsAt,
        locationId: data.locationId,
        tagIds: data.tagIds,
        ...(data.price !== undefined && { price: data.price }),
        ...(imageUrl !== undefined && { imageUrl }),
      });
    } catch (error) {
      applyServerErrors(error, setError, FIELDS);
    }
  });

  // Поля реєструються лише після завантаження довідників: інакше <select> отримав би значення
  // (defaultValues) до появи <option> і не показав би поточну локацію при редагуванні за прямим посиланням
  if (locationsQuery.isPending || tagsQuery.isPending) return <Loading />;

  const locationOptions = locationsQuery.data?.data ?? [];

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <FormField label="Назва" error={errors.title?.message}>
        <Input placeholder="Node.js Meetup" {...register('title')} />
      </FormField>

      <Controller
        control={control}
        name="description"
        render={({ field }) => (
          <FormField label="Опис" error={errors.description?.message}>
            <LazyRichTextEditor value={field.value} onChange={field.onChange} label="Опис" />
          </FormField>
        )}
      />

      <ImageUploadField
        label="Обкладинка"
        currentUrl={imageRemoved ? null : event?.imageUrl}
        onFileChange={(file) => {
          setImageFile(file);
          if (file) setImageRemoved(false);
        }}
        onRemove={() => setImageRemoved(true)}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Початок" error={errors.startsAt?.message}>
          <Input type="datetime-local" {...register('startsAt')} />
        </FormField>
        <FormField label="Завершення" error={errors.endsAt?.message}>
          <Input type="datetime-local" {...register('endsAt')} />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Ціна, ₴ (необов'язково)"
          error={errors.price?.message}
          hint="Порожньо — безкоштовно"
        >
          <Input type="number" min="0" step="0.01" placeholder="0" {...register('price')} />
        </FormField>
        <FormField
          label="Локація"
          error={errors.locationId?.message}
          hint={
            locationOptions.length === 0 && !locationsQuery.isPending
              ? 'Локацій ще немає'
              : undefined
          }
        >
          <Select {...register('locationId')}>
            <option value="">Оберіть локацію…</option>
            {locationOptions.map((location) => (
              <option key={location.id} value={location.id}>
                {location.name}, {location.city}
              </option>
            ))}
          </Select>
        </FormField>
      </div>
      {locationOptions.length === 0 && (
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Спочатку{' '}
          <Link to="/locations/new" className="text-primary-600 hover:underline">
            створіть локацію
          </Link>
          .
        </p>
      )}

      <Controller
        control={control}
        name="tagIds"
        render={({ field }) => (
          <fieldset>
            <legend className="mb-1 text-sm font-medium">Теги</legend>
            {(tagsQuery.data?.data ?? []).length === 0 ? (
              <p className="text-sm text-gray-500">Тегів ще немає</p>
            ) : (
              <div className="flex flex-wrap gap-3">
                {tagsQuery.data?.data.map((tag) => (
                  <label key={tag.id} className="flex items-center gap-1.5 text-sm">
                    <input
                      type="checkbox"
                      checked={field.value.includes(tag.id)}
                      onChange={(e) =>
                        field.onChange(
                          e.target.checked
                            ? [...field.value, tag.id]
                            : field.value.filter((id) => id !== tag.id)
                        )
                      }
                    />
                    #{tag.name}
                  </label>
                ))}
              </div>
            )}
          </fieldset>
        )}
      />

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={onCancel}
        submitLabel={event ? 'Зберегти' : 'Створити'}
        error={errors.root?.message}
      />
    </form>
  );
}
