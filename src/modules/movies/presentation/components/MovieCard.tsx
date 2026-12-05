import { Clock, Ticket } from '@phosphor-icons/react';
import { Link } from 'react-router';
import type { Movie } from '@/modules/movies/domain/entities/Movie';
import { Badge } from '@/shared/presentation/components/Badge';
import { Card } from '@/shared/presentation/components/Card';
import { PosterImage } from '@/shared/presentation/components/PosterImage';

export function MovieCard({
  movie,
  priority = false,
}: {
  movie: Movie;
  priority?: boolean;
}) {
  const activeSchedulesCount = movie.cinemas.reduce(
    (acc, group) => acc + group.functions.length,
    0,
  );

  return (
    <Card className="flex h-full flex-col overflow-hidden transition-colors hover:border-[var(--border-strong)]">
      <Link to={`/movies/${movie.id}`} className="group flex flex-1 flex-col">
        <div className="relative aspect-[2/3] w-full overflow-hidden bg-[var(--bg-subtle)]">
          <PosterImage
            src={movie.posterUrl}
            alt={`Poster de ${movie.title}`}
            title={movie.title}
            width={400}
            height={600}
            priority={priority}
            className="transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </div>

        <div className="flex flex-1 flex-col justify-between gap-3 p-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="neutral">{movie.classification}</Badge>
              {movie.isNewRelease ? <Badge tone="accent">Estreno</Badge> : null}
              {movie.isPreSale ? <Badge tone="warning">Preventa</Badge> : null}
            </div>

            <h2 className="font-display text-lg leading-snug font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-text)]">
              {movie.title}
            </h2>

            <p className="text-xs font-medium text-[var(--text-secondary)]">{movie.genre}</p>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock size={14} aria-hidden="true" />
              {movie.durationMinutes} min
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent-text)] tabular-nums">
              <Ticket size={14} aria-hidden="true" />
              {activeSchedulesCount > 0
                ? `${activeSchedulesCount} ${activeSchedulesCount === 1 ? 'funcion' : 'funciones'}`
                : 'Ver ficha'}
            </span>
          </div>
        </div>
      </Link>
    </Card>
  );
}
