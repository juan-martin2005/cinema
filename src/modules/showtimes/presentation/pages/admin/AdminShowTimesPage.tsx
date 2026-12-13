import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PencilSimple, Plus } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { container } from '@/app/di/container';
import type { Movie } from '@/modules/movies/domain/entities/Movie';
import type { ShowTime } from '@/modules/showtimes/domain/entities/ShowTime';
import { isValidShowTimeStartHour } from '@/modules/showtimes/domain/rules/showTimeRules';
import { AppError } from '@/shared/domain/errors/AppError';
import {
  formatLimaDateTime,
  minutesUntil,
  parseLimaDateTime,
} from '@/shared/domain/value-objects/LimaDateTime';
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
import { ModalDialog } from '@/shared/presentation/components/ModalDialog';
import { Select } from '@/shared/presentation/components/Select';
import { useToastStore } from '@/shared/presentation/stores/toastStore';

const showTimeSchema = z.object({
  movieId: z.string().min(1, 'Selecciona una pelicula.'),
  cinemaId: z.string().min(1, 'Selecciona un complejo.'),
  cinemaRoomId: z.string().min(1, 'Selecciona una sala.'),
  formatId: z.string().min(1, 'Selecciona un formato permitido.'),
  startTime: z
    .string()
    .min(1, 'Selecciona la fecha y hora de inicio.')
    .refine(
      (val) => isValidShowTimeStartHour(val),
      'El horario de inicio debe estar entre 10:00 y 22:59 (hora Lima).',
    ),
});

type ShowTimeFormValues = z.infer<typeof showTimeSchema>;
type ShowTimeStatusFilter = 'all' | 'active' | 'past';

const LIMA_DATE_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Lima',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function buildLimaPresetDateTime(daysAhead: number, hourMinute: string): string {
  const base = new Date(Date.now() + daysAhead * 86_400_000);
  const datePart = LIMA_DATE_FORMATTER.format(base);
  return `${datePart}T${hourMinute}`;
}

function formatEstimatedEndTime(startTime: string, durationMinutes: number | undefined): string | null {
  if (!startTime || !durationMinutes || durationMinutes <= 0) return null;
  const iso = startTime.length === 16 ? `${startTime}:00` : startTime;
  const parsed = parseLimaDateTime(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  const end = new Date(parsed.getTime() + durationMinutes * 60_000);
  return new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(end);
}

export function AdminShowTimesPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.pushToast);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingShowTime, setEditingShowTime] = useState<ShowTime | null>(null);
  const [editMovieMissing, setEditMovieMissing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [cinemaFilter, setCinemaFilter] = useState('');
  const [movieFilter, setMovieFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<ShowTimeStatusFilter>('all');

  const showTimesQuery = useQuery({
    queryKey: ['admin-showtimes'],
    queryFn: () => container.showtimes.get.getAll(),
  });

  const moviesQuery = useQuery({
    queryKey: ['admin-showtimes-movies'],
    queryFn: () => container.movies.search.execute({ page: 0, size: 100 }),
  });

  const cinemasQuery = useQuery({
    queryKey: ['admin-cinemas'],
    queryFn: () => container.cinemas.getAll.execute(),
  });

  const roomsQuery = useQuery({
    queryKey: ['admin-rooms'],
    queryFn: () => container.rooms.manage.getAll(),
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ShowTimeFormValues>({
    resolver: zodResolver(showTimeSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: {
      movieId: '',
      cinemaId: '',
      cinemaRoomId: '',
      formatId: '',
      startTime: '',
    },
  });

  const watchedMovieId = useWatch({ control, name: 'movieId', defaultValue: '' });
  const watchedCinemaId = useWatch({ control, name: 'cinemaId', defaultValue: '' });
  const watchedStartTime = useWatch({ control, name: 'startTime', defaultValue: '' });

  const cinemaMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of cinemasQuery.data ?? []) {
      map.set(c.id, c.name);
    }
    return map;
  }, [cinemasQuery.data]);

  const showTimeToMovieMap = useMemo(() => {
    const map = new Map<string, Movie>();
    for (const movie of moviesQuery.data?.items ?? []) {
      for (const group of movie.cinemas) {
        for (const fn of group.functions) {
          map.set(fn.id, movie);
        }
      }
    }
    return map;
  }, [moviesQuery.data?.items]);

  const selectedMovie = useMemo(
    () => (moviesQuery.data?.items ?? []).find((m) => m.id === watchedMovieId) ?? null,
    [moviesQuery.data?.items, watchedMovieId],
  );

  const selectedCinema = useMemo(
    () => (cinemasQuery.data ?? []).find((c) => c.id === watchedCinemaId) ?? null,
    [cinemasQuery.data, watchedCinemaId],
  );

  const roomsOfSelectedCinema = useMemo(
    () => (roomsQuery.data ?? []).filter((r) => r.cinemaId === watchedCinemaId),
    [roomsQuery.data, watchedCinemaId],
  );

  const estimatedEndPreview = useMemo(
    () => formatEstimatedEndTime(watchedStartTime, selectedMovie?.durationMinutes),
    [watchedStartTime, selectedMovie?.durationMinutes],
  );

  const statusCounts = useMemo(() => {
    const all = showTimesQuery.data ?? [];
    const active = all.filter((st) => minutesUntil(st.startTime) > 0).length;
    return { all: all.length, active, past: all.length - active };
  }, [showTimesQuery.data]);

  const filteredShowTimes = useMemo(() => {
    const list = showTimesQuery.data ?? [];
    return list.filter((st) => {
      if (cinemaFilter && st.room.cinemaId !== cinemaFilter) return false;
      if (movieFilter && showTimeToMovieMap.get(st.id)?.id !== movieFilter) return false;
      const isActive = minutesUntil(st.startTime) > 0;
      if (statusFilter === 'active' && !isActive) return false;
      if (statusFilter === 'past' && isActive) return false;
      return true;
    });
  }, [showTimesQuery.data, cinemaFilter, movieFilter, statusFilter, showTimeToMovieMap]);

  function openCreate() {
    const defaultMovieId = moviesQuery.data?.items[0]?.id ?? '';
    const defaultCinema = cinemasQuery.data?.[0];
    const defaultRoom = (roomsQuery.data ?? []).find((r) => r.cinemaId === defaultCinema?.id);
    const defaultFormat = defaultCinema?.formats[0];

    setEditingShowTime(null);
    setEditMovieMissing(false);
    setFormError(null);
    reset({
      movieId: defaultMovieId,
      cinemaId: defaultCinema?.id ?? '',
      cinemaRoomId: defaultRoom?.id ?? '',
      formatId: defaultFormat ? String(defaultFormat.id) : '',
      startTime: buildLimaPresetDateTime(1, '19:00'),
    });
    setModalOpen(true);
  }

  function openEdit(st: ShowTime) {
    const linkedMovie = showTimeToMovieMap.get(st.id);
    setEditingShowTime(st);
    setEditMovieMissing(!linkedMovie);
    setFormError(null);
    reset({
      movieId: linkedMovie?.id ?? '',
      cinemaId: st.room.cinemaId,
      cinemaRoomId: st.room.id,
      formatId: st.format ? String(st.format.id) : '',
      startTime: st.startTime.slice(0, 16),
    });
    setModalOpen(true);
  }

  function handleCinemaChange(nextCinemaId: string) {
    setValue('cinemaId', nextCinemaId, { shouldValidate: true });
    const firstRoom = (roomsQuery.data ?? []).find((r) => r.cinemaId === nextCinemaId);
    const nextCinema = (cinemasQuery.data ?? []).find((c) => c.id === nextCinemaId);
    setValue('cinemaRoomId', firstRoom?.id ?? '', { shouldValidate: true });
    setValue('formatId', nextCinema?.formats[0] ? String(nextCinema.formats[0].id) : '', {
      shouldValidate: true,
    });
  }

  async function onSubmit(values: ShowTimeFormValues) {
    setFormError(null);
    const formattedStart =
      values.startTime.length === 16 ? `${values.startTime}:00` : values.startTime;

    if (!editingShowTime && minutesUntil(formattedStart) <= 0) {
      setError('startTime', {
        message: 'La fecha de inicio debe ser posterior a la hora actual (Lima).',
      });
      return;
    }

    try {
      const payload = {
        movieId: values.movieId,
        cinemaRoomId: values.cinemaRoomId,
        formatId: Number(values.formatId),
        startTime: formattedStart,
      };
      const msg = editingShowTime
        ? await container.showtimes.manage.update(editingShowTime.id, payload)
        : await container.showtimes.manage.create(payload);

      await queryClient.invalidateQueries({ queryKey: ['admin-showtimes'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-showtimes-movies'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-summary-showtimes'] });
      await queryClient.invalidateQueries({ queryKey: ['movies'] });
      pushToast({ variant: 'success', title: 'Funcion guardada', description: msg });
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof AppError ? err.message : 'No pudimos guardar la funcion.');
    }
  }

  const timePresets = [
    { label: 'Hoy 19:00', value: buildLimaPresetDateTime(0, '19:00') },
    { label: 'Manana 16:00', value: buildLimaPresetDateTime(1, '16:00') },
    { label: 'Manana 19:00', value: buildLimaPresetDateTime(1, '19:00') },
    { label: 'Manana 21:00', value: buildLimaPresetDateTime(1, '21:00') },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Funciones</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Programa horarios entre las 10:00 y las 22:59 (hora Lima). El formato debe pertenecer
            al cine.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus size={18} aria-hidden="true" />
          <span>Nueva funcion</span>
        </Button>
      </div>

      {showTimesQuery.isSuccess && showTimesQuery.data.length > 0 ? (
        <Card className="space-y-4 p-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Filtrar por complejo"
              value={cinemaFilter}
              onChange={(e) => setCinemaFilter(e.target.value)}
            >
              <option value="">Todos los complejos</option>
              {(cinemasQuery.data ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>

            <Select
              label="Filtrar por pelicula (funciones activas)"
              value={movieFilter}
              onChange={(e) => setMovieFilter(e.target.value)}
            >
              <option value="">Todas las peliculas</option>
              {(moviesQuery.data?.items ?? []).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </Select>
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3"
          >
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar funciones por vigencia">
              {(
                [
                  { key: 'all', label: `Todas (${statusCounts.all})` },
                  { key: 'active', label: `Activas / futuras (${statusCounts.active})` },
                  { key: 'past', label: `Pasadas (${statusCounts.past})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  aria-pressed={statusFilter === tab.key}
                  onClick={() => setStatusFilter(tab.key)}
                  className={`min-h-10 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    statusFilter === tab.key
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                      : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <span className="tabular-nums text-xs text-[var(--text-secondary)]">
              Mostrando {filteredShowTimes.length} de {showTimesQuery.data.length}
            </span>
          </div>
        </Card>
      ) : null}

      {showTimesQuery.isPending ? <LoadingState label="Cargando funciones..." /> : null}
      {showTimesQuery.isError ? (
        <ErrorState
          message={
            showTimesQuery.error instanceof AppError
              ? showTimesQuery.error.message
              : 'Error cargando funciones.'
          }
          onRetry={() => void showTimesQuery.refetch()}
        />
      ) : null}

      {showTimesQuery.isSuccess && filteredShowTimes.length === 0 ? (
        <EmptyState
          title="No hay funciones con esos filtros"
          description={
            showTimesQuery.data.length === 0
              ? 'Crea la primera funcion seleccionando pelicula, sala y formato.'
              : 'Limpia los filtros para ver todas las funciones registradas.'
          }
          action={
            showTimesQuery.data.length > 0 ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setCinemaFilter('');
                  setMovieFilter('');
                  setStatusFilter('all');
                }}
              >
                Limpiar filtros
              </Button>
            ) : undefined
          }
        />
      ) : null}

      {showTimesQuery.isSuccess && filteredShowTimes.length > 0 ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Pelicula</th>
                  <th className="px-4 py-3">Inicio / Fin</th>
                  <th className="px-4 py-3">Complejo / Sala</th>
                  <th className="px-4 py-3">Formato</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredShowTimes.map((st) => {
                  const linkedMovie = showTimeToMovieMap.get(st.id);
                  const isActive = minutesUntil(st.startTime) > 0;
                  return (
                    <tr key={st.id}>
                      <td className="px-4 py-3">
                        {linkedMovie ? (
                          <span className="font-semibold text-[var(--text-primary)]">
                            {linkedMovie.title}
                          </span>
                        ) : (
                          <span className="text-xs text-[var(--text-secondary)]">
                            Sin catalogo activo
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="tabular-nums font-semibold">
                          {formatLimaDateTime(st.startTime)}
                        </div>
                        <div className="tabular-nums text-xs text-[var(--text-secondary)]">
                          Fin: {formatLimaDateTime(st.endTime)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium">
                          {cinemaMap.get(st.room.cinemaId) ?? st.room.cinemaId}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)]">{st.room.name}</div>
                      </td>
                      <td className="px-4 py-3">
                        {st.format ? (
                          <Badge tone="neutral" className="tabular-nums">
                            {st.format.name} ({Money.pen(st.format.price).format()})
                          </Badge>
                        ) : (
                          <span className="text-xs text-[var(--text-secondary)]">Sin formato</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={isActive ? 'success' : 'neutral'}>
                          {isActive ? 'Activa' : 'Pasada'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="secondary" size="sm" onClick={() => openEdit(st)}>
                          <PencilSimple size={15} aria-hidden="true" />
                          <span>Editar</span>
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      <ModalDialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editingShowTime ? 'Editar funcion' : 'Programar funcion'}
        maxWidthClass="max-w-xl"
      >
        {formError ? (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-[var(--status-error-fg)]/40 bg-[var(--status-error-bg)] p-3 text-sm font-medium text-[var(--status-error-fg)]"
          >
            {formError}
          </div>
        ) : null}

        {editMovieMissing ? (
          <div
            role="status"
            className="mb-4 rounded-lg border border-[var(--status-warning-fg)]/40 bg-[var(--status-warning-bg)] p-3 text-xs text-[var(--status-warning-fg)]"
          >
            Esta funcion es pasada y la API no devuelve su pelicula asociada en el listado global.
            Selecciona explicitamente la pelicula antes de guardar los cambios.
          </div>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Select
            label="Pelicula"
            required
            error={errors.movieId?.message}
            {...register('movieId')}
          >
            <option value="">Selecciona una pelicula</option>
            {(moviesQuery.data?.items ?? []).map((m) => (
              <option key={m.id} value={m.id}>
                {m.title} ({m.durationMinutes} min)
              </option>
            ))}
          </Select>

          <Select
            label="Complejo"
            required
            error={errors.cinemaId?.message}
            {...register('cinemaId', {
              onChange: (e: React.ChangeEvent<HTMLSelectElement>) => {
                handleCinemaChange(e.target.value);
              },
            })}
          >
            <option value="">Selecciona un cine</option>
            {(cinemasQuery.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Sala"
              required
              error={errors.cinemaRoomId?.message}
              {...register('cinemaRoomId')}
            >
              <option value="">Selecciona una sala</option>
              {roomsOfSelectedCinema.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </Select>

            <Select
              label="Formato permitido del cine"
              required
              error={errors.formatId?.message}
              {...register('formatId')}
            >
              <option value="">Selecciona un formato</option>
              {(selectedCinema?.formats ?? []).map((f) => (
                <option key={f.id} value={String(f.id)}>
                  {f.name} ({Money.pen(f.price).format()})
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <Input
              label="Fecha y hora de inicio (10:00 a 22:59, Lima)"
              type="datetime-local"
              required
              error={errors.startTime?.message}
              {...register('startTime')}
            />

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-[var(--text-secondary)]">Atajos:</span>
              {timePresets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setValue('startTime', preset.value, { shouldValidate: true })}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {estimatedEndPreview ? (
              <p className="tabular-nums text-xs text-[var(--text-secondary)]">
                Fin estimado de la proyeccion: <strong className="text-[var(--text-primary)]">{estimatedEndPreview}</strong>
              </p>
            ) : null}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" isLoading={isSubmitting} loadingLabel="Guardando...">
              {editingShowTime ? 'Actualizar funcion' : 'Crear funcion'}
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
