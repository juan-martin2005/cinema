import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { container } from '@/app/di/container';
import type { CinemaRoom, CreateSeatInput } from '@/modules/rooms/domain/entities/RoomAndSeat';
import { AppError } from '@/shared/domain/errors/AppError';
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

function buildGridSeats(rowCount: number, colsCount: number, disabledCells: Set<string>): CreateSeatInput[] {
  const seats: CreateSeatInput[] = [];
  for (let r = 0; r < rowCount; r += 1) {
    const rowLetter = String.fromCharCode(65 + r);
    const posY = r + 1;
    let seatNum = 1;
    for (let c = 0; c < colsCount; c += 1) {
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

  const [createOpen, setCreateOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<CinemaRoom | null>(null);
  const [roomToDelete, setRoomToDelete] = useState<CinemaRoom | null>(null);

  const [cinemaId, setCinemaId] = useState('');
  const [roomName, setRoomName] = useState('');
  const [rowCount, setRowCount] = useState(4);
  const [colCount, setColCount] = useState(8);
  const [aisleCells, setAisleCells] = useState<Set<string>>(() => new Set());
  const [editName, setEditName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const roomsQuery = useQuery({
    queryKey: ['admin-rooms'],
    queryFn: () => container.rooms.manage.getAll(),
  });

  const cinemasQuery = useQuery({
    queryKey: ['admin-cinemas'],
    queryFn: () => container.cinemas.getAll.execute(),
  });

  const cinemaNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of cinemasQuery.data ?? []) {
      map.set(c.id, c.name);
    }
    return map;
  }, [cinemasQuery.data]);

  const previewSeats = useMemo(
    () => buildGridSeats(rowCount, colCount, aisleCells),
    [rowCount, colCount, aisleCells],
  );

  function openCreate() {
    setCinemaId(cinemasQuery.data?.[0]?.id ?? '');
    setRoomName('');
    setRowCount(4);
    setColCount(8);
    setAisleCells(new Set());
    setFormError(null);
    setCreateOpen(true);
  }

  function toggleAisleCell(posX: number, posY: number) {
    const key = `${posX}-${posY}`;
    setAisleCells((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!cinemaId) {
      setFormError('Selecciona un cine.');
      return;
    }
    if (!roomName.trim()) {
      setFormError('Ingresa un nombre para la sala.');
      return;
    }
    if (previewSeats.length === 0) {
      setFormError('La sala debe tener al menos una butaca activa.');
      return;
    }

    setIsSaving(true);
    try {
      const msg = await container.rooms.manage.create({
        cinemaId,
        name: roomName,
        seats: previewSeats,
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-rooms'] });
      pushToast({ variant: 'success', title: 'Sala creada', description: msg });
      setCreateOpen(false);
    } catch (err) {
      setFormError(err instanceof AppError ? err.message : 'No pudimos crear la sala.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingRoom) return;
    if (!editName.trim()) {
      setFormError('El nombre de la sala es obligatorio.');
      return;
    }
    setIsSaving(true);
    setFormError(null);
    try {
      const msg = await container.rooms.manage.updateName(editingRoom.id, editName);
      await queryClient.invalidateQueries({ queryKey: ['admin-rooms'] });
      pushToast({ variant: 'success', title: 'Sala renombrada', description: msg });
      setEditingRoom(null);
    } catch (err) {
      setFormError(err instanceof AppError ? err.message : 'No pudimos renombrar la sala.');
    } finally {
      setIsSaving(false);
    }
  }

  async function confirmDelete() {
    if (!roomToDelete) return;
    try {
      const msg = await container.rooms.manage.delete(roomToDelete.id);
      await queryClient.invalidateQueries({ queryKey: ['admin-rooms'] });
      pushToast({ variant: 'info', title: 'Sala eliminada', description: msg });
      setRoomToDelete(null);
    } catch (err) {
      pushToast({
        variant: 'error',
        title: 'Error al eliminar',
        description: err instanceof AppError ? err.message : 'No se pudo eliminar la sala.',
      });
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

      {roomsQuery.isSuccess && roomsQuery.data.length === 0 ? (
        <EmptyState
          title="No hay salas creadas"
          description="Crea la primera sala asignandola a un cine existente."
        />
      ) : null}

      {roomsQuery.isSuccess && roomsQuery.data.length > 0 ? (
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
                {roomsQuery.data.map((room) => (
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
                      <div className="inline-flex gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setEditingRoom(room);
                            setEditName(room.name);
                            setFormError(null);
                          }}
                        >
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

        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Complejo"
              value={cinemaId}
              onChange={(e) => setCinemaId(e.target.value)}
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
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Filas (1 a 16)"
              type="number"
              min={1}
              max={16}
              value={rowCount}
              onChange={(e) => setRowCount(Math.min(16, Math.max(1, Number(e.target.value) || 1)))}
            />
            <Input
              label="Columnas (1 a 16)"
              type="number"
              min={1}
              max={16}
              value={colCount}
              onChange={(e) => setColCount(Math.min(16, Math.max(1, Number(e.target.value) || 1)))}
            />
          </div>

          <div className="space-y-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
              <span>Haz clic en una casilla para marcar o quitar un pasillo vacio.</span>
              <span className="tabular-nums font-semibold text-[var(--text-primary)]">
                Total butacas: {previewSeats.length}
              </span>
            </div>

            <div className="overflow-x-auto pt-2">
              <div className="inline-flex flex-col gap-1.5">
                {Array.from({ length: rowCount }, (_, rIdx) => {
                  const rowLetter = String.fromCharCode(65 + rIdx);
                  const posY = rIdx + 1;
                  return (
                    <div key={rowLetter} className="flex items-center gap-1.5">
                      <span className="w-5 text-center text-xs font-bold text-[var(--text-secondary)]">
                        {rowLetter}
                      </span>
                      {Array.from({ length: colCount }, (__, cIdx) => {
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
          </div>

          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" isLoading={isSaving} loadingLabel="Creando...">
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

        <form onSubmit={handleEditSubmit} className="space-y-4">
          <Input
            label="Nuevo nombre de sala"
            required
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
          />
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setEditingRoom(null)}>
              Cancelar
            </Button>
            <Button type="submit" isLoading={isSaving} loadingLabel="Guardando...">
              Guardar nombre
            </Button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={Boolean(roomToDelete)}
        onOpenChange={(open) => {
          if (!open) setRoomToDelete(null);
        }}
        title="Eliminar sala"
        description={
          roomToDelete ? `¿Seguro que deseas eliminar la sala ${roomToDelete.name}?` : undefined
        }
      >
        <div className="mt-4 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setRoomToDelete(null)}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={confirmDelete}>
            Eliminar
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
}
