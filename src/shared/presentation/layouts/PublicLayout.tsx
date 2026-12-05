import { List, SignOut, Ticket, UserCircle, X } from '@phosphor-icons/react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { container } from '@/app/di/container';
import { useAuthStore } from '@/modules/auth/presentation/stores/authStore';
import { Button } from '../components/Button';
import { SkipLink } from '../components/SkipLink';
import { ThemeToggle } from '../components/ThemeToggle';
import { useToastStore } from '../stores/toastStore';

function navLinkClass({ isActive }: { isActive: boolean }): string {
  return `inline-flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-[var(--bg-subtle)] text-[var(--accent-text)] font-semibold'
      : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
  }`;
}

export function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, isAuthenticated, isAdmin, clearSession } = useAuthStore();
  const pushToast = useToastStore((s) => s.pushToast);
  const navigate = useNavigate();

  async function handleLogout() {
    await container.auth.logout.execute();
    clearSession();
    setMobileMenuOpen(false);
    pushToast({
      variant: 'info',
      title: 'Sesion finalizada',
      description: 'Cerraste sesion correctamente.',
    });
    navigate('/');
  }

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

            <nav aria-label="Navegacion principal" className="hidden items-center gap-1 md:flex">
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

          <div className="hidden items-center gap-2 md:flex">
            <ThemeToggle />
            {isAuthenticated && user ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/account/security"
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                >
                  <UserCircle size={18} aria-hidden="true" />
                  <span>{user.name || user.email}</span>
                </Link>
                <Button variant="ghost" size="sm" onClick={handleLogout} aria-label="Cerrar sesion">
                  <SignOut size={18} aria-hidden="true" />
                  <span>Salir</span>
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/auth/login"
                  className="inline-flex min-h-11 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                >
                  Iniciar sesion
                </Link>
                <Link
                  to="/auth/register"
                  className="inline-flex min-h-11 items-center rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
                >
                  Crear cuenta
                </Link>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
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
            className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 md:hidden"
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
                  <Button variant="secondary" className="w-full" onClick={handleLogout}>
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

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 text-sm text-[var(--text-secondary)] sm:flex-row sm:items-center sm:px-6">
          <p className="font-medium text-[var(--text-primary)]">
            Cinema. Cartelera, salas y reservas en linea.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/" className="hover:text-[var(--text-primary)] hover:underline">
              Cartelera
            </Link>
            <Link to="/cinemas" className="hover:text-[var(--text-primary)] hover:underline">
              Cines
            </Link>
            {isAuthenticated ? (
              <Link to="/bookings" className="hover:text-[var(--text-primary)] hover:underline">
                Mis reservas
              </Link>
            ) : (
              <Link to="/auth/login" className="hover:text-[var(--text-primary)] hover:underline">
                Iniciar sesion
              </Link>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
