import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PencilSimple, Plus } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { container } from '@/app/di/container';
import type { ShowTime } from '@/modules/showtimes/domain/entities/ShowTime';
import { AppError } from '@/shared/domain/errors/AppError';
import { formatLimaDateTime } from '@/shared/domain/value-objects/LimaDateTime';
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

export function AdminShowTimesPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.pushToast);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingShowTime, setEditingShowTime] = useState<ShowTime | null>(null);
  const [movieId, setMovieId] = useState('');
  const [cinemaId, setCinemaId] = useState('');
  const [cinemaRoomId, setCinemaRoomId] = useState('');
  const [formatId, setFormatId] = useState<string>('');
  const [startTime, setStartTime] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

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

  const cinemaMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of cinemasQuery.data ?? []) {
      map.set(c.id, c.name);
    }
    return map;
  }, [cinemasQuery.data]);

  const selectedCinema = useMemo(
    () => (cinemasQuery.data ?? []).find((c) => c.id === cinemaId) ?? null,
    [cinemasQuery.data, cinemaId],
  );

  const roomsOfSelectedCinema = useMemo(
    () => (roomsQuery.data ?? []).filter((r) => r.cinemaId === cinemaId),
    [roomsQuery.data, cinemaId],
  );

  function openCreate() {
    const defaultMovieId = moviesQuery.data?.items[0]?.id ?? '';
    const defaultCinema = cinemasQuery.data?.[0];
    const defaultRoom = (roomsQuery.data ?? []).find((r) => r.cinemaId === defaultCinema?.id);
    const defaultFormat = defaultCinema?.formats[0];

    setEditingShowTime(null);
    setMovieId(defaultMovieId);
    setCinemaId(defaultCinema?.id ?? '');
    setCinemaRoomId(defaultRoom?.id ?? '');
    setFormatId(defaultFormat ? String(defaultFormat.id) : '');
    setStartTime('');
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(st: ShowTime) {
    setEditingShowTime(st);
    setMovieId(moviesQuery.data?.items[0]?.id ?? '');
    setCinemaId(st.room.cinemaId);
    setCinemaRoomId(st.room.id);
    setFormatId(st.format ? String(st.format.id) : '');
    setStartTime(st.startTime.slice(0, 16));
    setFormError(null);
    setModalOpen(true);
  }

  function handleCinemaChange(nextCinemaId: string) {
    setCinemaId(nextCinemaId);
    const firstRoom = (roomsQuery.data ?? []).find((r) => r.cinemaId === nextCinemaId);
    const nextCinema = (cinemasQuery.data ?? []).find((c) => c.id === nextCinemaId);
    setCinemaRoomId(firstRoom?.id ?? '');
    setFormatId(nextCinema?.formats[0] ? String(nextCinema.formats[0].id) : '');
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!movieId || !cinemaRoomId || !formatId || !startTime) {
      setFormError('Completa pelicula, complejo, sala, formato y fecha de inicio.');
      return;
    }

    const formattedStart = startTime.length === 16 ? `${startTime}:00` : startTime;
    setIsSaving(true);
    try {
      const payload = {
        movieId,
        cinemaRoomId,
        formatId: Number(formatId),
        startTime: formattedStart,
      };
      const msg = editingShowTime
        ? await container.showtimes.manage.update(editingShowTime.id, payload)
        : await container.showtimes.manage.create(payload);

      await queryClient.invalidateQueries({ queryKey: ['admin-showtimes'] });
      pushToast({ variant: 'success', title: 'Funcion guardada', description: msg });
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof AppError ? err.message : 'No pudimos guardar la funcion.');
    } finally {
      setIsSaving(false);
    }
  }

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

      {showTimesQuery.isSuccess && showTimesQuery.data.length === 0 ? (
        <EmptyState
          title="No hay funciones programadas"
          description="Crea la primera funcion seleccionando pelicula, sala y formato."
        />
      ) : null}

      {showTimesQuery.isSuccess && showTimesQuery.data.length > 0 ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Inicio</th>
                  <th className="px-4 py-3">Fin</th>
                  <th className="px-4 py-3">Complejo / Sala</th>
                  <th className="px-4 py-3">Formato</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {showTimesQuery.data.map((st) => (
                  <tr key={st.id}>
                    <td className="tabular-nums px-4 py-3 font-semibold">
                      {formatLimaDateTime(st.startTime)}
                    </td>
                    <td className="tabular-nums px-4 py-3 text-[var(--text-secondary)]">
                      {formatLimaDateTime(st.endTime)}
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
                    <td className="px-4 py-3 text-right">
                      <Button variant="secondary" size="sm" onClick={() => openEdit(st)}>
                        <PencilSimple size={15} aria-hidden="true" />
                        <span>Editar</span>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      <ModalDialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editingShowTime ? 'Editar funcion' : 'Programar funcion'}
      >
        {formError ? (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-[var(--status-error-fg)]/40 bg-[var(--status-error-bg)] p-3 text-sm font-medium text-[var(--status-error-fg)]"
          >
            {formError}
          </div>
        ) : null}

        <form onSubmit={onSubmit} className="space-y-4">
          <Select
            label="Pelicula"
            value={movieId}
            onChange={(e) => setMovieId(e.target.value)}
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
            value={cinemaId}
            onChange={(e) => handleCinemaChange(e.target.value)}
          >
            <option value="">Selecciona un cine</option>
            {(cinemasQuery.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>

          <Select
            label="Sala"
            value={cinemaRoomId}
            onChange={(e) => setCinemaRoomId(e.target.value)}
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
            value={formatId}
            onChange={(e) => setFormatId(e.target.value)}
          >
            <option value="">Selecciona un formato</option>
            {(selectedCinema?.formats ?? []).map((f) => (
              <option key={f.id} value={String(f.id)}>
                {f.name} ({Money.pen(f.price).format()})
              </option>
            ))}
          </Select>

          <Input
            label="Fecha y hora de inicio (10:00 a 22:59, Lima)"
            type="datetime-local"
            required
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" isLoading={isSaving} loadingLabel="Guardando...">
              {editingShowTime ? 'Actualizar funcion' : 'Crear funcion'}
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
