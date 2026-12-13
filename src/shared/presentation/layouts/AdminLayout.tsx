import {
  Armchair,
  ArrowLeft,
  Buildings,
  CalendarBlank,
  FilmStrip,
  Gauge,
  SignOut,
  Tag,
  Ticket,
  UserCircle,
  Users,
} from '@phosphor-icons/react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { container } from '@/app/di/container';
import { useAuthStore } from '@/modules/auth/presentation/stores/authStore';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SkipLink } from '../components/SkipLink';
import { ThemeToggle } from '../components/ThemeToggle';
import { useRouteDocumentTitle } from '../hooks/useDocumentTitle';
import { useToastStore } from '../stores/toastStore';

const ADMIN_LINKS = [
  { to: '/admin', label: 'Resumen', icon: Gauge, end: true },
  { to: '/admin/movies', label: 'Peliculas', icon: FilmStrip, end: false },
  { to: '/admin/cinemas', label: 'Cines', icon: Buildings, end: false },
  { to: '/admin/formats', label: 'Formatos', icon: Tag, end: false },
  { to: '/admin/rooms', label: 'Salas y butacas', icon: Armchair, end: false },
  { to: '/admin/showtimes', label: 'Funciones', icon: CalendarBlank, end: false },
  { to: '/admin/bookings', label: 'Reservas', icon: Ticket, end: false },
  { to: '/admin/users', label: 'Usuarios', icon: Users, end: false },
] as const;

export function AdminLayout() {
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { user, clearSession } = useAuthStore();
  const pushToast = useToastStore((s) => s.pushToast);
  const navigate = useNavigate();
  const location = useLocation();

  useRouteDocumentTitle(location.pathname);

  async function handleConfirmLogout() {
    setIsLoggingOut(true);
    try {
      await container.auth.logout.execute();
      clearSession();
      setLogoutOpen(false);
      pushToast({
        variant: 'info',
        title: 'Sesion finalizada',
        description: 'Cerraste sesion correctamente.',
      });
      navigate('/');
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <SkipLink targetId="admin-main" />

      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              to="/admin"
              className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap font-display text-xl font-bold text-[var(--text-primary)]"
            >
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 rounded-sm bg-[var(--accent-primary)]"
              />
              <span>Cinema Admin</span>
            </Link>
            <Link
              to="/"
              className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Ver cartelera</span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <Link
                to="/account/security"
                className="hidden min-h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] sm:inline-flex"
              >
                <UserCircle size={16} aria-hidden="true" />
                <span className="max-w-[130px] truncate">{user.name || user.email}</span>
              </Link>
            ) : null}
            <Button
              variant="ghost"
              size="sm"
              className="whitespace-nowrap"
              onClick={() => setLogoutOpen(true)}
              aria-label="Cerrar sesion"
            >
              <SignOut size={16} aria-hidden="true" />
              <span className="hidden sm:inline">Salir</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row">
        <aside className="w-full shrink-0 lg:w-60">
          <nav
            aria-label="Navegacion administrativa"
            className="flex flex-wrap gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 lg:flex-col"
          >
            {ADMIN_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex min-h-11 items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[var(--accent-primary)] text-white font-semibold'
                        : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                    }`
                  }
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </aside>

        <main id="admin-main" className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>

      <ConfirmDialog
        open={logoutOpen}
        onOpenChange={setLogoutOpen}
        tone="security"
        title="Cerrar sesion administrativa"
        description="Vas a cerrar tu sesion activa desde el panel de administracion."
        details={[
          'Deberas volver a iniciar sesion para acceder a las herramientas de gestion.',
          'Los cambios ya guardados en la base de datos se mantienen intactos.',
        ]}
        confirmLabel="Si, cerrar sesion"
        cancelLabel="Mantener sesion"
        isLoading={isLoggingOut}
        loadingLabel="Cerrando sesion..."
        onConfirm={handleConfirmLogout}
      />
    </div>
  );
}
