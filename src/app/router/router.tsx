import { createBrowserRouter } from 'react-router';
import { LoginPage } from '@/modules/auth/presentation/pages/LoginPage';
import { OAuthCallbackPage } from '@/modules/auth/presentation/pages/OAuthCallbackPage';
import { RegisterPage } from '@/modules/auth/presentation/pages/RegisterPage';
import { VerifyEmailPage } from '@/modules/auth/presentation/pages/VerifyEmailPage';
import { AdminBookingsPage } from '@/modules/bookings/presentation/pages/admin/AdminBookingsPage';
import { BookingDetailPage } from '@/modules/bookings/presentation/pages/BookingDetailPage';
import { MyBookingsPage } from '@/modules/bookings/presentation/pages/MyBookingsPage';
import { SeatSelectionPage } from '@/modules/bookings/presentation/pages/SeatSelectionPage';
import { AdminCinemasPage } from '@/modules/cinemas/presentation/pages/admin/AdminCinemasPage';
import { AdminFormatsPage } from '@/modules/cinemas/presentation/pages/admin/AdminFormatsPage';
import { CinemasPage } from '@/modules/cinemas/presentation/pages/CinemasPage';
import { AdminDashboardPage } from '@/modules/movies/presentation/pages/admin/AdminDashboardPage';
import { AdminMoviesPage } from '@/modules/movies/presentation/pages/admin/AdminMoviesPage';
import { HomeCatalogPage } from '@/modules/movies/presentation/pages/HomeCatalogPage';
import { MovieDetailPage } from '@/modules/movies/presentation/pages/MovieDetailPage';
import { PaymentCancelPage } from '@/modules/payments/presentation/pages/PaymentCancelPage';
import { PaymentSuccessPage } from '@/modules/payments/presentation/pages/PaymentSuccessPage';
import { AdminRoomsPage } from '@/modules/rooms/presentation/pages/admin/AdminRoomsPage';
import { AdminShowTimesPage } from '@/modules/showtimes/presentation/pages/admin/AdminShowTimesPage';
import { AccountSecurityPage } from '@/modules/users/presentation/pages/AccountSecurityPage';
import { AdminUsersPage } from '@/modules/users/presentation/pages/admin/AdminUsersPage';
import { AdminLayout } from '@/shared/presentation/layouts/AdminLayout';
import { PublicLayout } from '@/shared/presentation/layouts/PublicLayout';
import { NotFoundPage } from '@/shared/presentation/pages/NotFoundPage';
import { RequireAdmin, RequireAuth } from './RouteGuards';

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <HomeCatalogPage /> },
      { path: '/movies/:id', element: <MovieDetailPage /> },
      { path: '/cinemas', element: <CinemasPage /> },
      { path: '/showtimes/:showTimeId/seats', element: <SeatSelectionPage /> },
      { path: '/auth/login', element: <LoginPage /> },
      { path: '/auth/register', element: <RegisterPage /> },
      { path: '/auth/verify-email', element: <VerifyEmailPage /> },
      { path: '/auth/callback', element: <OAuthCallbackPage /> },
      {
        element: <RequireAuth />,
        children: [
          { path: '/bookings', element: <MyBookingsPage /> },
          { path: '/bookings/:id', element: <BookingDetailPage /> },
          { path: '/payment/success', element: <PaymentSuccessPage /> },
          { path: '/payment/cancel', element: <PaymentCancelPage /> },
          { path: '/account/security', element: <AccountSecurityPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/admin',
    element: <RequireAdmin />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { index: true, element: <AdminDashboardPage /> },
          { path: 'movies', element: <AdminMoviesPage /> },
          { path: 'cinemas', element: <AdminCinemasPage /> },
          { path: 'formats', element: <AdminFormatsPage /> },
          { path: 'rooms', element: <AdminRoomsPage /> },
          { path: 'showtimes', element: <AdminShowTimesPage /> },
          { path: 'bookings', element: <AdminBookingsPage /> },
          { path: 'users', element: <AdminUsersPage /> },
        ],
      },
    ],
  },
]);
