import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import FormActions from '@/components/crud/FormActions';
import FormField from '@/components/common/FormField';
import Input from '@/components/common/Input';
import Select from '@/components/common/Select';
import { makeUserSchema, type UserFormData, type UserFormInput } from '@/schemas/user.schema';
import { applyServerErrors } from '@/services/errors';
import type { User, UserPayload } from '@/types';

interface UserFormProps {
  user?: User | undefined;
  onSubmit: (payload: UserPayload) => Promise<void>;
  onCancel: () => void;
}

export default function UserForm({ user, onSubmit, onCancel }: UserFormProps) {
  const isEdit = user !== undefined;
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UserFormInput, unknown, UserFormData>({
    resolver: zodResolver(makeUserSchema(!isEdit)),
    defaultValues: user
      ? { name: user.name, email: user.email, role: user.role, password: '' }
      : { name: '', email: '', role: 'USER', password: '' },
  });

  const submit = handleSubmit(async ({ name, email, role, password }) => {
    try {
      await onSubmit({ name, email, role, ...(password && { password }) });
    } catch (error) {
      applyServerErrors(error, setError, ['name', 'email', 'role', 'password']);
    }
  });

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <FormField label="Ім'я" error={errors.name?.message}>
        <Input {...register('name')} />
      </FormField>
      <FormField label="Email" error={errors.email?.message}>
        <Input type="email" {...register('email')} />
      </FormField>
      <FormField
        label={isEdit ? 'Новий пароль' : 'Пароль'}
        error={errors.password?.message}
        hint={isEdit ? 'Залиште порожнім, щоб не змінювати' : 'Мінімум 8 символів'}
      >
        <Input type="password" autoComplete="new-password" {...register('password')} />
      </FormField>
      <FormField label="Роль" error={errors.role?.message}>
        <Select {...register('role')}>
          <option value="USER">Користувач</option>
          <option value="MODERATOR">Модератор</option>
          <option value="ADMIN">Адміністратор</option>
        </Select>
      </FormField>
      <FormActions
        isSubmitting={isSubmitting}
        onCancel={onCancel}
        submitLabel={isEdit ? 'Зберегти' : 'Створити'}
        error={errors.root?.message}
      />
    </form>
  );
}
