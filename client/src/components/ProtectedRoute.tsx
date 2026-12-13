import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import ForbiddenPage from '@/pages/ForbiddenPage';
import { selectIsAuthenticated, selectUser, useAuthStore } from '@/stores/authStore';
import type { Role } from '@/types';

interface ProtectedRouteProps {
  /** Дозволені ролі. Без параметра достатньо бути автентифікованим */
  roles?: Role[];
  /** Якщо не задано, відображається вкладений маршрут (<Outlet />) */
  children?: ReactNode;
}

/**
 * Захищений маршрут: гостя перенаправляє на /login, зберігаючи, куди він ішов (state.from);
 * користувачу з недостатньою роллю показує сторінку 403.
 * Це лише зручність інтерфейсу: справжній захист виконує сервер (401/403).
 */
export default function ProtectedRoute({ roles, children }: ProtectedRouteProps) {
  const isAuthenticated = useAuthStore(selectIsAuthenticated);
  const user = useAuthStore(selectUser);
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if (roles && (!user || !roles.includes(user.role))) {
    return <ForbiddenPage />;
  }
  return children ?? <Outlet />;
}

/** Сторінки входу й реєстрації недоступні вже автентифікованому користувачу */
export function GuestRoute({ children }: { children: ReactNode }) {
  const isAuthenticated = useAuthStore(selectIsAuthenticated);
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : children;
}
