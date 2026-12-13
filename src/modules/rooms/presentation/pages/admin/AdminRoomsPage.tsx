import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { container } from '@/app/di/container';
import type { CinemaRoom, CreateSeatInput } from '@/modules/rooms/domain/entities/RoomAndSeat';
import { SeatMapGrid } from '@/modules/rooms/presentation/components/SeatMapGrid';
import { AppError } from '@/shared/domain/errors/AppError';
import { Badge } from '@/shared/presentation/components/Badge';
import { Button } from '@/shared/presentation/components/Button';
import { Card } from '@/shared/presentation/components/Card';
import { ConfirmDialog } from '@/shared/presentation/components/ConfirmDialog';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/shared/presentation/components/DataStateView';
import { Input } from '@/shared/presentation/components/Input';
import { ModalDialog } from '@/shared/presentation/components/ModalDialog';
import { Select } from '@/shared/presentation/components/Select';
import { useToastStore } from '@/shared/presentation/stores/toastStore';

const createRoomSchema = z.object({
  cinemaId: z.string().min(1, 'Selecciona un complejo.'),
  name: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres.')
    .max(255, 'El nombre no puede superar los 255 caracteres.'),
  rowCount: z
    .number({ message: 'Ingresa un numero valido.' })
    .int('Debe ser un numero entero.')
    .min(1, 'Debe haber al menos 1 fila.')
    .max(16, 'Maximo 16 filas.'),
  colCount: z
    .number({ message: 'Ingresa un numero valido.' })
    .int('Debe ser un numero entero.')
    .min(1, 'Debe haber al menos 1 columna.')
    .max(16, 'Maximo 16 columnas.'),
});

const renameRoomSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres.')
    .max(255, 'El nombre no puede superar los 255 caracteres.'),
});

type CreateRoomFormValues = z.infer<typeof createRoomSchema>;
type RenameRoomFormValues = z.infer<typeof renameRoomSchema>;

function buildGridSeats(rowCount: number, colsCount: number, disabledCells: Set<string>): CreateSeatInput[] {
  const safeRows = Math.min(16, Math.max(1, Number.isFinite(rowCount) ? rowCount : 1));
  const safeCols = Math.min(16, Math.max(1, Number.isFinite(colsCount) ? colsCount : 1));
  const seats: CreateSeatInput[] = [];
  for (let r = 0; r < safeRows; r += 1) {
    const rowLetter = String.fromCharCode(65 + r);
    const posY = r + 1;
    let seatNum = 1;
    for (let c = 0; c < safeCols; c += 1) {
      const posX = c + 1;
      if (disabledCells.has(`${posX}-${posY}`)) {
        continue;
      }
      seats.push({
        rowLetter,
        number: seatNum,
        posX,
        posY,
      });
      seatNum += 1;
    }
  }
  return seats;
}

export function AdminRoomsPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.pushToast);

  const [cinemaFilter, setCinemaFilter] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<CinemaRoom | null>(null);
  const [inspectingRoom, setInspectingRoom] = useState<CinemaRoom | null>(null);
  const [roomToDelete, setRoomToDelete] = useState<CinemaRoom | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [aisleCells, setAisleCells] = useState<Set<string>>(() => new Set());
  const [seatsError, setSeatsError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const roomsQuery = useQuery({
    queryKey: ['admin-rooms'],
    queryFn: () => container.rooms.manage.getAll(),
  });

  const cinemasQuery = useQuery({
    queryKey: ['admin-cinemas'],
    queryFn: () => container.cinemas.getAll.execute(),
  });

  const inspectSeatsQuery = useQuery({
    queryKey: ['admin-room-seats', inspectingRoom?.id],
    queryFn: () => container.rooms.getSeats.execute(inspectingRoom!.id),
    enabled: Boolean(inspectingRoom),
  });

  const createForm = useForm<CreateRoomFormValues>({
    resolver: zodResolver(createRoomSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: {
      cinemaId: '',
      name: '',
      rowCount: 4,
      colCount: 8,
    },
  });

  const renameForm = useForm<RenameRoomFormValues>({
    resolver: zodResolver(renameRoomSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: {
      name: '',
    },
  });

  const watchedRows = useWatch({ control: createForm.control, name: 'rowCount', defaultValue: 4 });
  const watchedCols = useWatch({ control: createForm.control, name: 'colCount', defaultValue: 8 });
  const clampedRows = Math.min(16, Math.max(1, Number.isFinite(watchedRows) ? watchedRows : 1));
  const clampedCols = Math.min(16, Math.max(1, Number.isFinite(watchedCols) ? watchedCols : 1));

  const cinemaNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of cinemasQuery.data ?? []) {
      map.set(c.id, c.name);
    }
    return map;
  }, [cinemasQuery.data]);

  const filteredRooms = useMemo(() => {
    const list = roomsQuery.data ?? [];
    if (!cinemaFilter) return list;
    return list.filter((r) => r.cinemaId === cinemaFilter);
  }, [roomsQuery.data, cinemaFilter]);

  const previewSeats = useMemo(
    () => buildGridSeats(clampedRows, clampedCols, aisleCells),
    [clampedRows, clampedCols, aisleCells],
  );

  function openCreate() {
    createForm.reset({
      cinemaId: cinemasQuery.data?.[0]?.id ?? '',
      name: '',
      rowCount: 4,
      colCount: 8,
    });
    setAisleCells(new Set());
    setSeatsError(null);
    setFormError(null);
    setCreateOpen(true);
  }

  function openRename(room: CinemaRoom) {
    setEditingRoom(room);
    setFormError(null);
    renameForm.reset({ name: room.name });
  }

  function toggleAisleCell(posX: number, posY: number) {
    setSeatsError(null);
    const key = `${posX}-${posY}`;
    setAisleCells((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function applyCenterAisle() {
    if (clampedCols < 3) return;
    setSeatsError(null);
    const centerCols =
      clampedCols % 2 === 1
        ? [Math.ceil(clampedCols / 2)]
        : [clampedCols / 2, clampedCols / 2 + 1];
    const next = new Set<string>();
    for (let y = 1; y <= clampedRows; y += 1) {
      for (const x of centerCols) {
        next.add(`${x}-${y}`);
      }
    }
    setAisleCells(next);
  }

  function applySideAisles() {
    if (clampedCols < 5) return;
    setSeatsError(null);
    const next = new Set<string>();
    const leftCol = 2;
    const rightCol = clampedCols - 1;
    for (let y = 1; y <= clampedRows; y += 1) {
      next.add(`${leftCol}-${y}`);
      next.add(`${rightCol}-${y}`);
    }
    setAisleCells(next);
  }

  function clearAisles() {
    setSeatsError(null);
    setAisleCells(new Set());
  }

  async function handleCreateSubmit(values: CreateRoomFormValues) {
    setFormError(null);
    setSeatsError(null);
    if (previewSeats.length === 0) {
      setSeatsError('La sala debe tener al menos una butaca activa.');
      return;
    }

    try {
      const msg = await container.rooms.manage.create({
        cinemaId: values.cinemaId,
        name: values.name,
        seats: previewSeats,
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-rooms'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-summary-rooms'] });
      pushToast({ variant: 'success', title: 'Sala creada', description: msg });
      setCreateOpen(false);
    } catch (err) {
      setFormError(err instanceof AppError ? err.message : 'No pudimos crear la sala.');
    }
  }

  async function handleEditSubmit(values: RenameRoomFormValues) {
    if (!editingRoom) return;
    setFormError(null);
    try {
      const msg = await container.rooms.manage.updateName(editingRoom.id, values.name);
      await queryClient.invalidateQueries({ queryKey: ['admin-rooms'] });
      pushToast({ variant: 'success', title: 'Sala renombrada', description: msg });
      setEditingRoom(null);
    } catch (err) {
      setFormError(err instanceof AppError ? err.message : 'No pudimos renombrar la sala.');
    }
  }

  async function confirmDelete() {
    if (!roomToDelete) return;
    setIsDeleting(true);
    try {
      const msg = await container.rooms.manage.delete(roomToDelete.id);
      await queryClient.invalidateQueries({ queryKey: ['admin-rooms'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-summary-rooms'] });
      pushToast({ variant: 'info', title: 'Sala eliminada', description: msg });
      setRoomToDelete(null);
    } catch (err) {
      pushToast({
        variant: 'error',
        title: 'Error al eliminar',
        description: err instanceof AppError ? err.message : 'No se pudo eliminar la sala.',
      });
      setRoomToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            Salas y butacas
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Crea salas con su distribucion de asientos. Al editar una sala solo cambia su nombre.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus size={18} aria-hidden="true" />
          <span>Nueva sala</span>
        </Button>
      </div>

      {roomsQuery.isSuccess && roomsQuery.data.length > 0 ? (
        <Card className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-end">
          <div className="w-full max-w-sm">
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
          </div>
          <span className="tabular-nums text-xs text-[var(--text-secondary)]">
            Mostrando {filteredRooms.length} de {roomsQuery.data.length} salas
          </span>
        </Card>
      ) : null}

      {roomsQuery.isPending ? <LoadingState label="Cargando salas..." /> : null}
      {roomsQuery.isError ? (
        <ErrorState
          message={
            roomsQuery.error instanceof AppError
              ? roomsQuery.error.message
              : 'Error cargando salas.'
          }
          onRetry={() => void roomsQuery.refetch()}
        />
      ) : null}

      {roomsQuery.isSuccess && filteredRooms.length === 0 ? (
        <EmptyState
          title="No hay salas para mostrar"
          description={
            roomsQuery.data.length === 0
              ? 'Crea la primera sala asignandola a un cine existente.'
              : 'No se encontraron salas para el complejo seleccionado.'
          }
          action={
            cinemaFilter ? (
              <Button variant="secondary" onClick={() => setCinemaFilter('')}>
                Ver todas las salas
              </Button>
            ) : undefined
          }
        />
      ) : null}

      {roomsQuery.isSuccess && filteredRooms.length > 0 ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Sala</th>
                  <th className="px-4 py-3">Complejo</th>
                  <th className="px-4 py-3">Formatos del cine</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredRooms.map((room) => (
                  <tr key={room.id}>
                    <td className="px-4 py-3 font-semibold">{room.name}</td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">
                      {cinemaNameMap.get(room.cinemaId) ?? room.cinemaId}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {room.formats.map((f) => (
                          <Badge key={f} tone="neutral">
                            {f}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setInspectingRoom(room)}
                        >
                          <Eye size={15} aria-hidden="true" />
                          <span>Ver mapa</span>
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => openRename(room)}>
                          <PencilSimple size={15} aria-hidden="true" />
                          <span>Renombrar</span>
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => setRoomToDelete(room)}>
                          <Trash size={15} aria-hidden="true" />
                          <span>Eliminar</span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      <ModalDialog
        open={Boolean(inspectingRoom)}
        onOpenChange={(open) => {
          if (!open) setInspectingRoom(null);
        }}
        title={inspectingRoom ? `Mapa de butacas: ${inspectingRoom.name}` : 'Mapa de butacas'}
        description={
          inspectingRoom
            ? cinemaNameMap.get(inspectingRoom.cinemaId) ?? undefined
            : undefined
        }
        maxWidthClass="max-w-3xl"
      >
        {inspectSeatsQuery.isPending ? <LoadingState label="Cargando mapa de asientos..." /> : null}
        {inspectSeatsQuery.isError ? (
          <ErrorState
            message={
              inspectSeatsQuery.error instanceof AppError
                ? inspectSeatsQuery.error.message
                : 'No pudimos cargar los asientos de la sala.'
            }
            onRetry={() => void inspectSeatsQuery.refetch()}
          />
        ) : null}
        {inspectSeatsQuery.isSuccess ? (
          inspectSeatsQuery.data.length === 0 ? (
            <EmptyState
              title="Sala sin butacas registradas"
              description="Esta sala no tiene asientos configurados."
            />
          ) : (
            <SeatMapGrid
              seats={inspectSeatsQuery.data}
              occupiedSeatLabels={[]}
              selectedSeatIds={[]}
              maxSeats={0}
              onToggleSeat={() => {}}
              readOnly
            />
          )
        ) : null}
      </ModalDialog>

      <ModalDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Crear sala y distribucion de butacas"
        maxWidthClass="max-w-3xl"
      >
        {formError ? (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-[var(--status-error-fg)]/40 bg-[var(--status-error-bg)] p-3 text-sm font-medium text-[var(--status-error-fg)]"
          >
            {formError}
          </div>
        ) : null}

        <form onSubmit={createForm.handleSubmit(handleCreateSubmit)} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Complejo"
              required
              error={createForm.formState.errors.cinemaId?.message}
              {...createForm.register('cinemaId')}
            >
              <option value="">Selecciona un cine</option>
              {(cinemasQuery.data ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>

            <Input
              label="Nombre de la sala"
              required
              placeholder="Ejemplo: Sala 5 IMAX"
              error={createForm.formState.errors.name?.message}
              {...createForm.register('name')}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Filas (1 a 16)"
              type="number"
              min={1}
              max={16}
              required
              error={createForm.formState.errors.rowCount?.message}
              {...createForm.register('rowCount', { valueAsNumber: true })}
            />
            <Input
              label="Columnas (1 a 16)"
              type="number"
              min={1}
              max={16}
              required
              error={createForm.formState.errors.colCount?.message}
              {...createForm.register('colCount', { valueAsNumber: true })}
            />
          </div>

          <div className="space-y-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
              <span>Haz clic en una casilla o usa un patron rapido para definir pasillos.</span>
              <span className="tabular-nums font-semibold text-[var(--text-primary)]">
                Total butacas: {previewSeats.length}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={clampedCols < 3}
                onClick={applyCenterAisle}
                className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50"
              >
                Pasillo central
              </button>
              <button
                type="button"
                disabled={clampedCols < 5}
                onClick={applySideAisles}
                className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50"
              >
                Pasillos laterales
              </button>
              <button
                type="button"
                onClick={clearAisles}
                className="rounded-md border border-[var(--border-subtle)] bg-transparent px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                Limpiar pasillos
              </button>
            </div>

            <div className="overflow-x-auto pt-1">
              <div className="inline-flex flex-col gap-1.5">
                {Array.from({ length: clampedRows }, (_, rIdx) => {
                  const rowLetter = String.fromCharCode(65 + rIdx);
                  const posY = rIdx + 1;
                  return (
                    <div key={rowLetter} className="flex items-center gap-1.5">
                      <span className="w-5 text-center text-xs font-bold text-[var(--text-secondary)]">
                        {rowLetter}
                      </span>
                      {Array.from({ length: clampedCols }, (__, cIdx) => {
                        const posX = cIdx + 1;
                        const isAisle = aisleCells.has(`${posX}-${posY}`);
                        return (
                          <button
                            key={`${posX}-${posY}`}
                            type="button"
                            onClick={() => toggleAisleCell(posX, posY)}
                            aria-pressed={!isAisle}
                            aria-label={`Fila ${rowLetter}, columna ${posX}, ${isAisle ? 'pasillo vacio' : 'butaca activa'}`}
                            className={`h-8 w-8 rounded border text-[11px] font-semibold tabular-nums ${
                              isAisle
                                ? 'border-dashed border-[var(--border-strong)] bg-transparent text-[var(--text-secondary)]'
                                : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                            }`}
                          >
                            {isAisle ? ' ' : posX}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
            {seatsError ? (
              <p role="alert" className="text-xs font-medium text-[var(--status-error-fg)]">
                {seatsError}
              </p>
            ) : null}
          </div>

          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              isLoading={createForm.formState.isSubmitting}
              loadingLabel="Creando..."
            >
              Crear sala
            </Button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={Boolean(editingRoom)}
        onOpenChange={(open) => {
          if (!open) setEditingRoom(null);
        }}
        title="Renombrar sala"
        description="Por contrato de la API, la edicion de sala modifica unicamente su nombre."
      >
        {formError ? (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-[var(--status-error-fg)]/40 bg-[var(--status-error-bg)] p-3 text-sm font-medium text-[var(--status-error-fg)]"
          >
            {formError}
          </div>
        ) : null}

        <form onSubmit={renameForm.handleSubmit(handleEditSubmit)} noValidate className="space-y-4">
          <Input
            label="Nuevo nombre de sala"
            required
            error={renameForm.formState.errors.name?.message}
            {...renameForm.register('name')}
          />
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setEditingRoom(null)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              isLoading={renameForm.formState.isSubmitting}
              loadingLabel="Guardando..."
            >
              Guardar nombre
            </Button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(roomToDelete)}
        onOpenChange={(open) => {
          if (!open) setRoomToDelete(null);
        }}
        tone="danger"
        title="Eliminar sala"
        description={
          roomToDelete
            ? `Vas a eliminar definitivamente la sala ${roomToDelete.name}.`
            : 'Vas a eliminar esta sala.'
        }
        details={[
          'Se eliminara la sala junto con su configuracion de mapa de butacas.',
          'Si existen funciones o reservas vinculadas, el backend rechazara la eliminacion.',
          'Esta accion no se puede deshacer.',
        ]}
        confirmLabel="Si, eliminar sala"
        cancelLabel="Cancelar"
        isLoading={isDeleting}
        loadingLabel="Eliminando..."
        onConfirm={confirmDelete}
      />
    </div>
  );
}
