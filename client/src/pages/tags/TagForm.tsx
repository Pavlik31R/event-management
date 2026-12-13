import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import FormActions from '@/components/crud/FormActions';
import FormField from '@/components/common/FormField';
import Input from '@/components/common/Input';
import { tagSchema, type TagFormData } from '@/schemas/tag.schema';
import { applyServerErrors } from '@/services/errors';
import type { Tag, TagPayload } from '@/types';

interface TagFormProps {
  tag?: Tag | undefined;
  onSubmit: (payload: TagPayload) => Promise<void>;
  onCancel: () => void;
}

export default function TagForm({ tag, onSubmit, onCancel }: TagFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<TagFormData>({
    resolver: zodResolver(tagSchema),
    defaultValues: { name: tag?.name ?? '' },
  });

  const submit = handleSubmit(async (data) => {
    try {
      await onSubmit(data);
    } catch (error) {
      applyServerErrors(error, setError, ['name']);
    }
  });

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <FormField label="Назва" error={errors.name?.message} hint="Зберігається в нижньому регістрі">
        <Input placeholder="backend" {...register('name')} />
      </FormField>
      <FormActions
        isSubmitting={isSubmitting}
        onCancel={onCancel}
        submitLabel={tag ? 'Зберегти' : 'Створити'}
        error={errors.root?.message}
      />
    </form>
  );
}
