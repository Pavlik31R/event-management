import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import Layout from '@/components/layout/Layout';
import Loading from '@/components/common/Loading';
import ProtectedRoute, { GuestRoute } from '@/components/ProtectedRoute';
import HomePage from '@/pages/HomePage';
import AboutPage from '@/pages/AboutPage';
import NotFoundPage from '@/pages/NotFoundPage';

// Усе, що потрібно лише після входу (панель із Socket.io та Headless UI) або у формах (React Hook Form + Zod),
// не входить у стартове завантаження публічних сторінок
const DashboardLayout = lazy(() => import('@/components/layout/DashboardLayout'));
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/RegisterPage'));

// Сторінки панелі керування завантажуються окремими фрагментами (code splitting)
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const EventsListPage = lazy(() => import('@/pages/events/EventsListPage'));
const EventDetailPage = lazy(() => import('@/pages/events/EventDetailPage'));
const EventFormPage = lazy(() => import('@/pages/events/EventFormPage'));
const CalendarPage = lazy(() => import('@/pages/CalendarPage'));
const NotificationsPage = lazy(() => import('@/pages/NotificationsPage'));
const TicketsListPage = lazy(() => import('@/pages/tickets/TicketsListPage'));
const LocationsListPage = lazy(() => import('@/pages/locations/LocationsListPage'));
const LocationFormPage = lazy(() => import('@/pages/locations/LocationFormPage'));
const TagsListPage = lazy(() => import('@/pages/tags/TagsListPage'));
const TagFormPage = lazy(() => import('@/pages/tags/TagFormPage'));
const UsersListPage = lazy(() => import('@/pages/users/UsersListPage'));
const UserFormPage = lazy(() => import('@/pages/users/UserFormPage'));

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route
            path="/login"
            element={
              <GuestRoute>
                <LoginPage />
              </GuestRoute>
            }
          />
          <Route
            path="/register"
            element={
              <GuestRoute>
                <RegisterPage />
              </GuestRoute>
            }
          />

          {/* Публічна частина */}
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* Панель керування: потрібен вхід */}
          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="events" element={<EventsListPage />} />
            <Route path="events/:id" element={<EventDetailPage />} />
            <Route path="calendar" element={<CalendarPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="tickets" element={<TicketsListPage />} />

            {/* Модератор і адміністратор */}
            <Route element={<ProtectedRoute roles={['MODERATOR', 'ADMIN']} />}>
              <Route path="events/new" element={<EventFormPage />} />
              <Route path="events/:id/edit" element={<EventFormPage />} />
              <Route path="locations" element={<LocationsListPage />} />
              <Route path="locations/new" element={<LocationFormPage />} />
              <Route path="locations/:id/edit" element={<LocationFormPage />} />
              <Route path="tags" element={<TagsListPage />} />
              <Route path="tags/new" element={<TagFormPage />} />
              <Route path="tags/:id/edit" element={<TagFormPage />} />
            </Route>

            {/* Лише адміністратор */}
            <Route element={<ProtectedRoute roles={['ADMIN']} />}>
              <Route path="users" element={<UsersListPage />} />
              <Route path="users/new" element={<UserFormPage />} />
              <Route path="users/:id/edit" element={<UserFormPage />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
