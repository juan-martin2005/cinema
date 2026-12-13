import { List, SignOut, Ticket, UserCircle, X } from '@phosphor-icons/react';
import { useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router';
import { container } from '@/app/di/container';
import { useAuthStore } from '@/modules/auth/presentation/stores/authStore';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SkipLink } from '../components/SkipLink';
import { ThemeToggle } from '../components/ThemeToggle';
import { useRouteDocumentTitle } from '../hooks/useDocumentTitle';
import { useToastStore } from '../stores/toastStore';

function navLinkClass({ isActive }: { isActive: boolean }): string {
  return `inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-[var(--bg-subtle)] text-[var(--accent-text)] font-semibold'
      : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
  }`;
}

export function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { user, isAuthenticated, isAdmin, clearSession } = useAuthStore();
  const pushToast = useToastStore((s) => s.pushToast);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  useRouteDocumentTitle(location.pathname);

  if (location.pathname === '/' && (searchParams.has('code') || searchParams.has('error'))) {
    return <Navigate to={`/auth/callback?${searchParams.toString()}`} replace />;
  }

  async function handleConfirmLogout() {
    setIsLoggingOut(true);
    try {
      await container.auth.logout.execute();
      clearSession();
      setMobileMenuOpen(false);
      setLogoutConfirmOpen(false);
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

  const currentYear = new Date().getFullYear();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <SkipLink />

      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              to="/"
              className="inline-flex min-h-11 items-center gap-2 font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]"
            >
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 rounded-sm bg-[var(--accent-primary)]"
              />
              <span>Cinema</span>
            </Link>

            <nav aria-label="Navegacion principal" className="hidden items-center gap-1 lg:flex">
              <NavLink to="/" end className={navLinkClass}>
                Cartelera
              </NavLink>
              <NavLink to="/cinemas" className={navLinkClass}>
                Cines
              </NavLink>
              {isAuthenticated ? (
                <NavLink to="/bookings" className={navLinkClass}>
                  Mis reservas
                </NavLink>
              ) : null}
              {isAdmin ? (
                <NavLink to="/admin" className={navLinkClass}>
                  Panel admin
                </NavLink>
              ) : null}
            </nav>
          </div>

          <div className="hidden items-center gap-2 lg:flex">
            <ThemeToggle />
            {isAuthenticated && user ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/account/security"
                  className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                >
                  <UserCircle size={18} aria-hidden="true" />
                  <span className="max-w-[140px] truncate">{user.name || user.email}</span>
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  className="whitespace-nowrap"
                  onClick={() => setLogoutConfirmOpen(true)}
                  aria-label="Cerrar sesion"
                >
                  <SignOut size={18} aria-hidden="true" />
                  <span>Salir</span>
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/auth/login"
                  className="inline-flex min-h-11 items-center whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                >
                  Iniciar sesion
                </Link>
                <Link
                  to="/auth/register"
                  className="inline-flex min-h-11 items-center whitespace-nowrap rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
                >
                  Crear cuenta
                </Link>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <ThemeToggle />
            <button
              type="button"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileMenuOpen ? 'Cerrar menu' : 'Abrir menu'}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
            >
              {mobileMenuOpen ? (
                <X size={20} aria-hidden="true" />
              ) : (
                <List size={20} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen ? (
          <nav
            id="mobile-nav-drawer"
            aria-label="Navegacion movil"
            className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 lg:hidden"
          >
            <div className="flex flex-col gap-2">
              <NavLink
                to="/"
                end
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                Cartelera
              </NavLink>
              <NavLink
                to="/cinemas"
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                Cines
              </NavLink>
              {isAuthenticated ? (
                <>
                  <NavLink
                    to="/bookings"
                    onClick={() => setMobileMenuOpen(false)}
                    className={navLinkClass}
                  >
                    <Ticket size={16} className="mr-1.5" aria-hidden="true" />
                    Mis reservas
                  </NavLink>
                  <NavLink
                    to="/account/security"
                    onClick={() => setMobileMenuOpen(false)}
                    className={navLinkClass}
                  >
                    Seguridad de cuenta
                  </NavLink>
                </>
              ) : null}
              {isAdmin ? (
                <NavLink
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className={navLinkClass}
                >
                  Panel admin
                </NavLink>
              ) : null}

              <div className="mt-2 border-t border-[var(--border-subtle)] pt-3">
                {isAuthenticated ? (
                  <Button
                    variant="secondary"
                    className="w-full"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setLogoutConfirmOpen(true);
                    }}
                  >
                    Cerrar sesion
                  </Button>
                ) : (
                  <div className="flex flex-col gap-2">
                    <Link
                      to="/auth/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)]"
                    >
                      Iniciar sesion
                    </Link>
                    <Link
                      to="/auth/register"
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white"
                    >
                      Crear cuenta
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </nav>
        ) : null}
      </header>

      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-10">
        <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <div className="space-y-3">
              <Link
                to="/"
                className="inline-flex items-center gap-2 font-display text-xl font-bold text-[var(--text-primary)]"
              >
                <span
                  aria-hidden="true"
                  className="inline-block h-3 w-3 rounded-sm bg-[var(--accent-primary)]"
                />
                <span>Cinema</span>
              </Link>
              <p className="max-w-sm text-sm leading-relaxed text-[var(--text-secondary)]">
                Plataforma en linea para consultar la cartelera vigente, explorar sedes y formatos
                de proyeccion, elegir butacas en tiempo real y gestionar tus reservas digitales.
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Tarifas expresadas en soles (PEN) y horarios en zona horaria America/Lima.
              </p>
            </div>

            <div className="space-y-3">
              <h2 className="font-display text-sm font-semibold tracking-wide text-[var(--text-primary)] uppercase">
                Navegacion
              </h2>
              <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
                <li>
                  <Link to="/" className="hover:text-[var(--text-primary)] hover:underline">
                    Cartelera de peliculas
                  </Link>
                </li>
                <li>
                  <Link to="/cinemas" className="hover:text-[var(--text-primary)] hover:underline">
                    Complejos y formatos
                  </Link>
                </li>
                {isAuthenticated ? (
                  <>
                    <li>
                      <Link
                        to="/bookings"
                        className="hover:text-[var(--text-primary)] hover:underline"
                      >
                        Mis reservas y entradas
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/account/security"
                        className="hover:text-[var(--text-primary)] hover:underline"
                      >
                        Seguridad de cuenta
                      </Link>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <Link
                        to="/auth/login"
                        className="hover:text-[var(--text-primary)] hover:underline"
                      >
                        Iniciar sesion
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/auth/register"
                        className="hover:text-[var(--text-primary)] hover:underline"
                      >
                        Crear cuenta
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/auth/verify-email"
                        className="hover:text-[var(--text-primary)] hover:underline"
                      >
                        Verificar correo por OTP
                      </Link>
                    </li>
                  </>
                )}
                {isAdmin ? (
                  <li>
                    <Link to="/admin" className="hover:text-[var(--text-primary)] hover:underline">
                      Panel administrativo
                    </Link>
                  </li>
                ) : null}
              </ul>
            </div>

            <div className="space-y-3">
              <h2 className="font-display text-sm font-semibold tracking-wide text-[var(--text-primary)] uppercase">
                Condiciones de reserva
              </h2>
              <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
                <li>Seleccion de hasta 10 butacas por operacion.</li>
                <li>Compra en linea habilitada hasta 35 minutos antes de cada funcion.</li>
                <li>Pagos procesados de forma segura mediante Stripe Checkout.</li>
              </ul>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-2 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--text-secondary)] sm:flex-row sm:items-center">
            <p>© {currentYear} Cinema. Todos los derechos reservados.</p>
            <p>Atencion de reservas y verificacion de tickets en linea.</p>
          </div>
        </div>
      </footer>

      <ConfirmDialog
        open={logoutConfirmOpen}
        onOpenChange={setLogoutConfirmOpen}
        tone="security"
        title="Cerrar sesion"
        description="Vas a cerrar tu sesion activa en este navegador."
        details={[
          'Deberas volver a iniciar sesion para consultar tus entradas o confirmar nuevas reservas.',
          'Si tienes butacas seleccionadas sin confirmar, la seleccion actual se perdera.',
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
