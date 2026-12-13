import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, CalendarBlank, Clock, MapPin } from '@phosphor-icons/react';
import { useMemo } from 'react';
import { Link, useParams } from 'react-router';
import { container } from '@/app/di/container';
import { canBookShowTime } from '@/modules/showtimes/domain/rules/showTimeRules';
import { AppError } from '@/shared/domain/errors/AppError';
import {
  formatLimaLongDate,
  formatLimaShortDate,
  formatLimaTime,
  getLimaDateKey,
} from '@/shared/domain/value-objects/LimaDateTime';
import { Money } from '@/shared/domain/value-objects/Money';
import { Badge } from '@/shared/presentation/components/Badge';
import { Card } from '@/shared/presentation/components/Card';
import { PosterImage } from '@/shared/presentation/components/PosterImage';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/shared/presentation/components/DataStateView';

export function MovieDetailPage() {
  const { id } = useParams<{ id: string }>();

  const movieQuery = useQuery({
    queryKey: ['movie', id],
    queryFn: () => container.movies.getDetail.execute(id!),
    enabled: Boolean(id),
  });

  const cinemasQuery = useQuery({
    queryKey: ['cinemas', 'all'],
    queryFn: () => container.cinemas.getAll.execute(),
  });

  const cinemaMap = useMemo(() => {
    const map = new Map<string, { name: string; address: string; city: string }>();
    for (const c of cinemasQuery.data ?? []) {
      map.set(c.id, { name: c.name, address: c.address, city: c.city });
    }
    return map;
  }, [cinemasQuery.data]);

  if (movieQuery.isPending) {
    return <LoadingState label="Cargando detalle de la pelicula..." />;
  }

  if (movieQuery.isError) {
    return (
      <ErrorState
        message={
          movieQuery.error instanceof AppError
            ? movieQuery.error.message
            : 'No pudimos cargar la pelicula solicitada.'
        }
        onRetry={() => void movieQuery.refetch()}
      />
    );
  }

  const movie = movieQuery.data;

  return (
    <div className="space-y-8">
      <div>
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--accent-text)] hover:underline"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Volver a cartelera</span>
        </Link>
      </div>

      <Card className="overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] md:grid-cols-[200px_1fr]">
          <div className="mx-auto mt-4 w-44 overflow-hidden rounded-lg sm:mx-0 sm:mt-0 sm:w-full sm:rounded-none">
            <div className="aspect-[2/3] w-full bg-[var(--bg-subtle)] sm:h-full">
              <PosterImage
                src={movie.posterUrl}
                alt={`Poster de ${movie.title}`}
                title={movie.title}
                width={300}
                height={450}
                priority
              />
            </div>
          </div>

          <div className="space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="neutral">{movie.classification}</Badge>
              <Badge tone="neutral">
                <Clock size={14} aria-hidden="true" />
                {movie.durationMinutes} min
              </Badge>
              {movie.isNewRelease ? <Badge tone="accent">Estreno</Badge> : null}
              {movie.isPreSale ? <Badge tone="warning">Preventa</Badge> : null}
            </div>

            <div className="space-y-2">
              <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
                {movie.title}
              </h1>
              <p className="text-sm font-medium text-[var(--text-secondary)]">
                Genero: {movie.genre}
                {movie.openingDate
                  ? ` | Estreno: ${formatLimaLongDate(movie.openingDate)}`
                  : ''}
              </p>
            </div>

            <p className="max-w-3xl text-base leading-relaxed text-[var(--text-primary)]">
              {movie.description}
            </p>
          </div>
        </div>
      </Card>

      <section aria-labelledby="showtimes-heading" className="space-y-4">
        <div className="space-y-1">
          <h2 id="showtimes-heading" className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Funciones disponibles
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Los horarios se muestran en hora de Lima (America/Lima). Las reservas en linea cierran
            35 minutos antes del inicio.
          </p>
        </div>

        {movie.cinemas.length === 0 ? (
          <EmptyState
            title="Sin funciones programadas por ahora"
            description="Esta pelicula no tiene horarios activos publicados en este momento."
          />
        ) : (
          <div className="space-y-6">
            {movie.cinemas.map((group) => {
              const cinemaInfo = cinemaMap.get(group.cinemaId);
              const byDate = new Map<string, typeof group.functions>();
              for (const fn of group.functions) {
                const dateKey = getLimaDateKey(fn.startTime);
                const list = byDate.get(dateKey) ?? [];
                list.push(fn);
                byDate.set(dateKey, list);
              }

              return (
                <Card key={group.cinemaId} className="space-y-5 p-6">
                  <div className="border-b border-[var(--border-subtle)] pb-4">
                    <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                      {cinemaInfo ? cinemaInfo.name : `Complejo ${group.cinemaId.slice(0, 8)}`}
                    </h3>
                    {cinemaInfo ? (
                      <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)]">
                        <MapPin size={16} aria-hidden="true" />
                        <span>
                          {cinemaInfo.address}, {cinemaInfo.city}
                        </span>
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-5">
                    {Array.from(byDate.entries()).map(([dateKey, functions]) => (
                      <div key={dateKey} className="space-y-3">
                        <div className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                          <CalendarBlank size={16} aria-hidden="true" />
                          <span className="capitalize">
                            {formatLimaShortDate(functions[0].startTime)}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          {functions.map((fn) => {
                            const bookable = canBookShowTime(fn.startTime);
                            const priceText = fn.format
                              ? Money.pen(fn.format.price).format()
                              : 'Tarifa por sede';

                            return (
                              <div
                                key={fn.id}
                                className="flex flex-col justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
                              >
                                <div className="space-y-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="tabular-nums text-lg font-bold text-[var(--text-primary)]">
                                      {formatLimaTime(fn.startTime)}
                                    </span>
                                    {fn.format ? (
                                      <Badge tone="neutral">{fn.format.name}</Badge>
                                    ) : null}
                                  </div>
                                  <p className="text-xs text-[var(--text-secondary)]">
                                    {fn.room.name} (fin aprox.{' '}
                                    <span className="tabular-nums">
                                      {formatLimaTime(fn.endTime)}
                                    </span>
                                    )
                                  </p>
                                  <p className="tabular-nums text-sm font-semibold text-[var(--accent-text)]">
                                    {priceText} por entrada
                                  </p>
                                </div>

                                {bookable ? (
                                  <Link
                                    to={`/showtimes/${fn.id}/seats`}
                                    state={{ movieTitle: movie.title, movieId: movie.id }}
                                    className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
                                  >
                                    Elegir butacas
                                  </Link>
                                ) : (
                                  <span className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-center text-xs font-medium text-[var(--text-secondary)]">
                                    Venta cerrada (menos de 35 min)
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
