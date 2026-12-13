import { usePageTitle } from '@/hooks/usePageTitle';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router';
import Button from '@/components/common/Button';
import FormField from '@/components/common/FormField';
import Input from '@/components/common/Input';
import { loginSchema, type LoginFormData } from '@/schemas/auth.schema';
import { authService } from '@/services/auth';
import { getErrorMessage } from '@/services/errors';

export default function LoginPage() {
  usePageTitle('Вхід');
  const navigate = useNavigate();
  const location = useLocation();
  // Куди повернути користувача після входу (його зберіг ProtectedRoute)
  const from =
    (location.state as { from?: { pathname: string; search?: string } } | null)?.from ?? null;

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (data: LoginFormData) => {
    try {
      await authService.login(data);
      navigate(from ? `${from.pathname}${from.search ?? ''}` : '/dashboard', { replace: true });
    } catch (error) {
      setError('root', { message: getErrorMessage(error, 'Помилка входу') });
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4 dark:bg-gray-950">
      <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-lg dark:bg-gray-900">
        <h1 className="mb-6 text-center text-3xl font-bold">Вхід</h1>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField label="Email" error={errors.email?.message}>
            <Input
              type="email"
              autoComplete="email"
              placeholder="your@email.com"
              {...register('email')}
            />
          </FormField>

          <FormField label="Пароль" error={errors.password?.message}>
            <Input
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              {...register('password')}
            />
          </FormField>

          {errors.root && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {errors.root.message}
            </p>
          )}

          <Button type="submit" className="w-full" isLoading={isSubmitting}>
            Увійти
          </Button>
        </form>

        <p className="mt-4 text-center text-sm">
          Немає акаунта?{' '}
          <Link to="/register" className="text-primary-600 hover:underline">
            Зареєструватися
          </Link>
        </p>
      </div>
    </div>
  );
}
