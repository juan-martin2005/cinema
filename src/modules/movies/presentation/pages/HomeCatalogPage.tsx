import { useQuery } from '@tanstack/react-query';
import { MagnifyingGlass } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { container } from '@/app/di/container';
import { AppError } from '@/shared/domain/errors/AppError';
import { formatLimaLongDate } from '@/shared/domain/value-objects/LimaDateTime';
import { Badge } from '@/shared/presentation/components/Badge';
import { Button } from '@/shared/presentation/components/Button';
import { Card } from '@/shared/presentation/components/Card';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/shared/presentation/components/DataStateView';
import { Input } from '@/shared/presentation/components/Input';
import { Pagination } from '@/shared/presentation/components/Pagination';
import { PosterImage } from '@/shared/presentation/components/PosterImage';
import { Select } from '@/shared/presentation/components/Select';
import { useDebouncedValue } from '@/shared/presentation/hooks/useDebouncedValue';
import { MovieCard } from '../components/MovieCard';

type ReleaseFilter = 'all' | 'new' | 'presale';

export function HomeCatalogPage() {
  const [page, setPage] = useState(0);
  const [titleInput, setTitleInput] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('');
  const [releaseFilter, setReleaseFilter] = useState<ReleaseFilter>('all');

  const debouncedTitle = useDebouncedValue(titleInput, 300);

  const genresCatalogQuery = useQuery({
    queryKey: ['movies', 'genres-catalog'],
    queryFn: () => container.movies.search.execute({ page: 0, size: 100 }),
    staleTime: 5 * 60_000,
  });

  const availableGenres = useMemo(() => {
    const set = new Set<string>();
    for (const movie of genresCatalogQuery.data?.items ?? []) {
      if (movie.genre.trim()) set.add(movie.genre.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
  }, [genresCatalogQuery.data?.items]);

  const moviesQuery = useQuery({
    queryKey: ['movies', page, debouncedTitle, selectedGenre],
    queryFn: () =>
      container.movies.search.execute({
        page,
        size: 12,
        title: debouncedTitle,
        genre: selectedGenre || undefined,
      }),
  });

  const filteredItems = useMemo(() => {
    const items = moviesQuery.data?.items ?? [];
    if (releaseFilter === 'new') return items.filter((m) => m.isNewRelease);
    if (releaseFilter === 'presale') return items.filter((m) => m.isPreSale);
    return items;
  }, [moviesQuery.data?.items, releaseFilter]);

  const featuredMovie =
    page === 0 && !debouncedTitle && !selectedGenre && releaseFilter === 'all'
      ? filteredItems[0]
      : undefined;

  const gridItems = useMemo(() => {
    if (featuredMovie && filteredItems.length > 1) {
      return filteredItems.filter((movie) => movie.id !== featuredMovie.id);
    }
    return filteredItems;
  }, [featuredMovie, filteredItems]);

  return (
    <div className="space-y-8">
      <section aria-labelledby="catalog-heading" className="space-y-4">
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-6 md:flex-row md:items-end">
          <div className="space-y-2">
            <h1
              id="catalog-heading"
              className="font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl"
            >
              Cartelera de cine
            </h1>
            <p className="max-w-2xl text-sm text-[var(--text-secondary)] sm:text-base">
              Explora las peliculas disponibles, revisa los horarios por sede y reserva tus butacas.
            </p>
          </div>
          <Link
            to="/cinemas"
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            Explorar complejos y formatos
          </Link>
        </div>

        {featuredMovie ? (
          <Card className="overflow-hidden">
            <div className="grid grid-cols-1 sm:grid-cols-[165px_1fr] md:grid-cols-[185px_1fr]">
              <div className="mx-auto mt-4 w-40 overflow-hidden rounded-lg sm:mx-0 sm:mt-0 sm:w-full sm:rounded-none">
                <div className="aspect-[2/3] w-full bg-[var(--bg-subtle)] sm:h-full">
                  <PosterImage
                    src={featuredMovie.posterUrl}
                    alt={`Poster de ${featuredMovie.title}`}
                    title={featuredMovie.title}
                    width={260}
                    height={390}
                    priority
                  />
                </div>
              </div>
              <div className="flex flex-col justify-between gap-4 p-5 sm:p-6">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="accent">En cartelera</Badge>
                    <Badge tone="neutral">{featuredMovie.classification}</Badge>
                    <Badge tone="neutral">{featuredMovie.durationMinutes} min</Badge>
                    {featuredMovie.isNewRelease ? <Badge tone="accent">Estreno</Badge> : null}
                    {featuredMovie.isPreSale ? <Badge tone="warning">Preventa</Badge> : null}
                  </div>
                  <h2 className="font-display text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
                    {featuredMovie.title}
                  </h2>
                  <p className="text-sm font-medium text-[var(--text-secondary)]">
                    {featuredMovie.genre}
                    {featuredMovie.openingDate
                      ? `, estreno ${formatLimaLongDate(featuredMovie.openingDate)}`
                      : ''}
                  </p>
                  <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-primary)]">
                    {featuredMovie.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    to={`/movies/${featuredMovie.id}`}
                    className="inline-flex min-h-11 items-center rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
                  >
                    Ver horarios y reservar
                  </Link>
                </div>
              </div>
            </div>
          </Card>
        ) : null}
      </section>

      <section aria-label="Filtros de cartelera" className="space-y-4">
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 md:grid-cols-2 lg:grid-cols-[1fr_1fr_auto]">
          <Input
            label="Buscar por titulo"
            placeholder="Ejemplo: Dune, Interstellar..."
            value={titleInput}
            onChange={(e) => {
              setTitleInput(e.target.value);
              setPage(0);
            }}
          />
          <Select
            label="Filtrar por genero"
            value={selectedGenre}
            onChange={(e) => {
              setSelectedGenre(e.target.value);
              setPage(0);
            }}
          >
            <option value="">Todos los generos</option>
            {availableGenres.map((genre) => (
              <option key={genre} value={genre}>
                {genre}
              </option>
            ))}
          </Select>
          <div className="flex flex-col justify-end gap-1.5 md:col-span-2 lg:col-span-1">
            <span className="text-sm font-medium text-[var(--text-primary)]">Estado</span>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por tipo de lanzamiento">
              {(
                [
                  { key: 'all', label: 'Todas' },
                  { key: 'new', label: 'Estrenos' },
                  { key: 'presale', label: 'Preventa' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  aria-pressed={releaseFilter === tab.key}
                  onClick={() => setReleaseFilter(tab.key)}
                  className={`min-h-11 whitespace-nowrap rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${
                    releaseFilter === tab.key
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                      : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {moviesQuery.isPending ? <LoadingState label="Cargando cartelera..." /> : null}

        {moviesQuery.isError ? (
          <ErrorState
            message={
              moviesQuery.error instanceof AppError
                ? moviesQuery.error.message
                : 'No pudimos cargar las peliculas.'
            }
            onRetry={() => void moviesQuery.refetch()}
          />
        ) : null}

        {moviesQuery.isSuccess && filteredItems.length === 0 ? (
          <EmptyState
            title="No encontramos peliculas con esos criterios"
            description="Prueba limpiando el buscador o cambiando el filtro de lanzamiento."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setTitleInput('');
                  setSelectedGenre('');
                  setReleaseFilter('all');
                  setPage(0);
                }}
              >
                <MagnifyingGlass size={16} aria-hidden="true" />
                <span>Limpiar filtros</span>
              </Button>
            }
          />
        ) : null}

        {moviesQuery.isSuccess && gridItems.length > 0 ? (
          <>
            {featuredMovie ? (
              <div className="flex items-center justify-between gap-2 pt-2">
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                  Mas peliculas en cartelera
                </h2>
                <span className="tabular-nums text-xs text-[var(--text-secondary)]">
                  {moviesQuery.data.totalElements} disponibles
                </span>
              </div>
            ) : null}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {gridItems.map((movie, idx) => (
                <MovieCard key={movie.id} movie={movie} priority={idx < 2 && !featuredMovie} />
              ))}
            </div>

            <Pagination
              page={moviesQuery.data.page}
              totalPages={moviesQuery.data.totalPages}
              onPageChange={(nextPage) => setPage(nextPage)}
            />
          </>
        ) : null}
      </section>
    </div>
  );
}
