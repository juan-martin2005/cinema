import { useQuery } from '@tanstack/react-query';
import { Armchair, MapPin } from '@phosphor-icons/react';
import { useState } from 'react';
import { container } from '@/app/di/container';
import { AppError } from '@/shared/domain/errors/AppError';
import { Money } from '@/shared/domain/value-objects/Money';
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
import { useDebouncedValue } from '@/shared/presentation/hooks/useDebouncedValue';

export function CinemasPage() {
  const [page, setPage] = useState(0);
  const [cityInput, setCityInput] = useState('');
  const [nameInput, setNameInput] = useState('');

  const debouncedCity = useDebouncedValue(cityInput, 300);
  const debouncedName = useDebouncedValue(nameInput, 300);

  const cinemasQuery = useQuery({
    queryKey: ['cinemas', 'filtered', page, debouncedCity, debouncedName],
    queryFn: () =>
      container.cinemas.search.execute({
        page,
        size: 12,
        city: debouncedCity,
        name: debouncedName,
      }),
  });

  return (
    <div className="space-y-8">
      <div className="space-y-2 border-b border-[var(--border-subtle)] pb-6">
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)] sm:text-4xl">
          Complejos y formatos
        </h1>
        <p className="max-w-2xl text-sm text-[var(--text-secondary)] sm:text-base">
          Consulta las sedes disponibles, sus ubicaciones, cantidad de salas y tarifas vigentes por
          formato en soles (PEN).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-2">
        <Input
          label="Buscar por ciudad"
          placeholder="Ejemplo: Lima"
          value={cityInput}
          onChange={(e) => {
            setCityInput(e.target.value);
            setPage(0);
          }}
        />
        <Input
          label="Buscar por nombre del complejo"
          placeholder="Ejemplo: San Miguel, Jockey..."
          value={nameInput}
          onChange={(e) => {
            setNameInput(e.target.value);
            setPage(0);
          }}
        />
      </div>

      {cinemasQuery.isPending ? <LoadingState label="Cargando cines..." /> : null}

      {cinemasQuery.isError ? (
        <ErrorState
          message={
            cinemasQuery.error instanceof AppError
              ? cinemasQuery.error.message
              : 'No pudimos cargar el directorio de cines.'
          }
          onRetry={() => void cinemasQuery.refetch()}
        />
      ) : null}

      {cinemasQuery.isSuccess && cinemasQuery.data.items.length === 0 ? (
        <EmptyState
          title="No encontramos complejos con esos filtros"
          description="Ajusta la ciudad o el nombre de busqueda para ver las sedes disponibles."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setCityInput('');
                setNameInput('');
                setPage(0);
              }}
            >
              Limpiar filtros
            </Button>
          }
        />
      ) : null}

      {cinemasQuery.isSuccess && cinemasQuery.data.items.length > 0 ? (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {cinemasQuery.data.items.map((cinema) => (
              <Card key={cinema.id} className="flex flex-col overflow-hidden">
                {cinema.img ? (
                  <div className="aspect-[16/9] max-h-48 w-full overflow-hidden bg-[var(--bg-subtle)]">
                    <img
                      src={cinema.img}
                      alt={`Instalaciones de ${cinema.name}`}
                      width={800}
                      height={450}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : null}

                <div className="flex flex-1 flex-col justify-between gap-4 p-6">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone="neutral">{cinema.city}</Badge>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                        <Armchair size={16} aria-hidden="true" />
                        {cinema.roomQuantity} {cinema.roomQuantity === 1 ? 'sala' : 'salas'}
                      </span>
                    </div>

                    <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                      {cinema.name}
                    </h2>

                    <p className="inline-flex items-start gap-1.5 text-sm text-[var(--text-secondary)]">
                      <MapPin size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                      <span>
                        {cinema.address}
                        {cinema.secondAddress ? `, ${cinema.secondAddress}` : ''}
                      </span>
                    </p>

                    {cinema.description ? (
                      <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                        {cinema.description}
                      </p>
                    ) : null}
                  </div>

                  <div className="border-t border-[var(--border-subtle)] pt-4">
                    <h3 className="text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
                      Formatos y tarifas base
                    </h3>
                    {cinema.formats.length > 0 ? (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {cinema.formats.map((format) => (
                          <Badge key={format.id} tone="neutral" className="tabular-nums">
                            {format.name}: {Money.pen(format.price).format()}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-[var(--text-secondary)]">
                        Sin formatos asignados.
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Pagination
            page={cinemasQuery.data.page}
            totalPages={cinemasQuery.data.totalPages}
            onPageChange={(nextPage) => setPage(nextPage)}
          />
        </>
      ) : null}
    </div>
  );
}
