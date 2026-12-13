import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import FormActions from '@/components/crud/FormActions';
import FormField from '@/components/common/FormField';
import Input from '@/components/common/Input';
import {
  locationSchema,
  type LocationFormData,
  type LocationFormInput,
} from '@/schemas/location.schema';
import { applyServerErrors } from '@/services/errors';
import type { Location, LocationPayload } from '@/types';

interface LocationFormProps {
  location?: Location | undefined;
  onSubmit: (payload: LocationPayload) => Promise<void>;
  onCancel: () => void;
}

export default function LocationForm({ location, onSubmit, onCancel }: LocationFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LocationFormInput, unknown, LocationFormData>({
    resolver: zodResolver(locationSchema),
    defaultValues: location
      ? {
          name: location.name,
          address: location.address,
          city: location.city,
          capacity: location.capacity,
        }
      : { name: '', address: '', city: '', capacity: '' },
  });

  const submit = handleSubmit(async (data) => {
    try {
      await onSubmit(data);
    } catch (error) {
      applyServerErrors(error, setError, ['name', 'address', 'city', 'capacity']);
    }
  });

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <FormField label="Назва" error={errors.name?.message}>
        <Input placeholder="Конференц-зал" {...register('name')} />
      </FormField>
      <FormField label="Адреса" error={errors.address?.message}>
        <Input placeholder="вул. Волі, 10" {...register('address')} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Місто" error={errors.city?.message}>
          <Input placeholder="Луцьк" {...register('city')} />
        </FormField>
        <FormField label="Місткість" error={errors.capacity?.message}>
          <Input type="number" min="1" placeholder="100" {...register('capacity')} />
        </FormField>
      </div>
      <FormActions
        isSubmitting={isSubmitting}
        onCancel={onCancel}
        submitLabel={location ? 'Зберегти' : 'Створити'}
        error={errors.root?.message}
      />
    </form>
  );
}
