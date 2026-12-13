import { useQuery } from '@tanstack/react-query';
import { Plus, WarningCircle } from '@phosphor-icons/react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { container } from '@/app/di/container';
import { minutesUntil } from '@/shared/domain/value-objects/LimaDateTime';
import { Card } from '@/shared/presentation/components/Card';
import { LoadingState } from '@/shared/presentation/components/DataStateView';

export function AdminDashboardPage() {
  const moviesQuery = useQuery({
    queryKey: ['admin-summary-movies'],
    queryFn: () => container.movies.search.execute({ page: 0, size: 1 }),
  });
  const cinemasQuery = useQuery({
    queryKey: ['admin-summary-cinemas'],
    queryFn: () => container.cinemas.getAll.execute(),
  });
  const formatsQuery = useQuery({
    queryKey: ['admin-summary-formats'],
    queryFn: () => container.formats.manage.getAll(),
  });
  const roomsQuery = useQuery({
    queryKey: ['admin-summary-rooms'],
    queryFn: () => container.rooms.manage.getAll(),
  });
  const showTimesQuery = useQuery({
    queryKey: ['admin-summary-showtimes'],
    queryFn: () => container.showtimes.get.getAll(),
  });
  const bookingsQuery = useQuery({
    queryKey: ['admin-summary-bookings'],
    queryFn: () => container.bookings.admin.getPaginated(0, 1),
  });
  const usersQuery = useQuery({
    queryKey: ['admin-summary-users'],
    queryFn: () => container.users.getAll.execute(),
  });

  const isLoading =
    moviesQuery.isPending ||
    cinemasQuery.isPending ||
    formatsQuery.isPending ||
    roomsQuery.isPending ||
    showTimesQuery.isPending ||
    bookingsQuery.isPending ||
    usersQuery.isPending;

  const { totalShowTimes, activeShowTimes } = useMemo(() => {
    const list = showTimesQuery.data ?? [];
    const active = list.filter((st) => minutesUntil(st.startTime) > 0).length;
    return { totalShowTimes: list.length, activeShowTimes: active };
  }, [showTimesQuery.data]);

  const cards = [
    {
      label: 'Peliculas registradas',
      value: moviesQuery.data?.totalElements ?? 0,
      meta: 'Catalogo total',
      to: '/admin/movies',
    },
    {
      label: 'Cines activos',
      value: cinemasQuery.data?.length ?? 0,
      meta: 'Sedes habilitadas',
      to: '/admin/cinemas',
    },
    {
      label: 'Formatos y tarifas',
      value: formatsQuery.data?.length ?? 0,
      meta: 'Precios base (PEN)',
      to: '/admin/formats',
    },
    {
      label: 'Salas configuradas',
      value: roomsQuery.data?.length ?? 0,
      meta: 'Mapas de butacas',
      to: '/admin/rooms',
    },
    {
      label: 'Funciones activas',
      value: activeShowTimes,
      meta: `${totalShowTimes} totales en historial`,
      to: '/admin/showtimes',
    },
    {
      label: 'Reservas totales',
      value: bookingsQuery.data?.totalElements ?? 0,
      meta: 'Historial global',
      to: '/admin/bookings',
    },
    {
      label: 'Usuarios registrados',
      value: usersQuery.data?.length ?? 0,
      meta: 'Clientes y administradores',
      to: '/admin/users',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-1 border-b border-[var(--border-subtle)] pb-4">
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          Panel de administracion
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Totales reales consultados desde la API de Cinema. Selecciona una seccion para gestionar
          el catalogo y las operaciones.
        </p>
      </div>

      {showTimesQuery.isSuccess && activeShowTimes === 0 ? (
        <div
          role="status"
          className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--status-warning-fg)]/40 bg-[var(--status-warning-bg)] p-4 text-[var(--status-warning-fg)] sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <WarningCircle size={22} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
            <div className="space-y-1 text-sm">
              <p className="font-semibold">Sin funciones futuras activas en cartelera</p>
              <p className="text-xs leading-relaxed">
                Actualmente hay 0 funciones con fecha futura. Programa nuevos horarios para que los
                clientes puedan elegir butacas desde el detalle de cada pelicula.
              </p>
            </div>
          </div>
          <Link
            to="/admin/showtimes"
            className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            Programar funcion
          </Link>
        </div>
      ) : null}

      {isLoading ? (
        <LoadingState label="Cargando resumen administrativo..." />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {cards.map((card) => (
            <Link key={card.to} to={card.to} className="group block">
              <Card className="flex h-full flex-col justify-between p-5 transition-colors group-hover:border-[var(--accent-primary)]">
                <div>
                  <p className="text-sm font-medium text-[var(--text-secondary)]">{card.label}</p>
                  <p className="mt-2 tabular-nums font-display text-3xl font-bold text-[var(--text-primary)]">
                    {card.value}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{card.meta}</p>
                </div>
                <span className="mt-4 inline-block text-xs font-semibold text-[var(--accent-text)] group-hover:underline">
                  Administrar
                </span>
              </Card>
            </Link>
          ))}

          <Card className="flex h-full flex-col justify-between border-dashed p-5">
            <div className="space-y-2">
              <p className="text-sm font-semibold text-[var(--text-primary)]">Accesos rapidos</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Atajos directos a las altas mas frecuentes.
              </p>
            </div>
            <div className="mt-3 flex flex-col gap-2">
              <Link
                to="/admin/showtimes"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                <Plus size={14} aria-hidden="true" />
                <span>Nueva funcion</span>
              </Link>
              <Link
                to="/admin/movies"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                <Plus size={14} aria-hidden="true" />
                <span>Nueva pelicula</span>
              </Link>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
