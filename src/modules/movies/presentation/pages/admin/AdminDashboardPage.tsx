import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { container } from '@/app/di/container';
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
  const roomsQuery = useQuery({
    queryKey: ['admin-summary-rooms'],
    queryFn: () => container.rooms.manage.getAll(),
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
    roomsQuery.isPending ||
    bookingsQuery.isPending ||
    usersQuery.isPending;

  const cards = [
    {
      label: 'Peliculas registradas',
      value: moviesQuery.data?.totalElements ?? 0,
      to: '/admin/movies',
    },
    {
      label: 'Cines activos',
      value: cinemasQuery.data?.length ?? 0,
      to: '/admin/cinemas',
    },
    {
      label: 'Salas configuradas',
      value: roomsQuery.data?.length ?? 0,
      to: '/admin/rooms',
    },
    {
      label: 'Reservas totales',
      value: bookingsQuery.data?.totalElements ?? 0,
      to: '/admin/bookings',
    },
    {
      label: 'Usuarios registrados',
      value: usersQuery.data?.length ?? 0,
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

      {isLoading ? (
        <LoadingState label="Cargando resumen administrativo..." />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => (
            <Link key={card.to} to={card.to} className="group block">
              <Card className="p-6 transition-colors group-hover:border-[var(--accent-primary)]">
                <p className="text-sm font-medium text-[var(--text-secondary)]">{card.label}</p>
                <p className="mt-2 tabular-nums font-display text-3xl font-bold text-[var(--text-primary)]">
                  {card.value}
                </p>
                <span className="mt-3 inline-block text-xs font-semibold text-[var(--accent-text)] group-hover:underline">
                  Administrar
                </span>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
