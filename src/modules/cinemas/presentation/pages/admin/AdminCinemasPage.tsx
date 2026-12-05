import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { container } from '@/app/di/container';
import type { Cinema } from '@/modules/cinemas/domain/entities/Cinema';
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
import { ModalDialog } from '@/shared/presentation/components/ModalDialog';
import { Textarea } from '@/shared/presentation/components/Textarea';
import { useToastStore } from '@/shared/presentation/stores/toastStore';

const cinemaSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio.'),
  img: z.string().optional(),
  address: z.string().trim().min(1, 'La direccion es obligatoria.'),
  secondAddress: z.string().optional(),
  city: z.string().trim().min(1, 'La ciudad es obligatoria.'),
  latitude: z.string().optional(),
  longitude: z.string().optional(),
  roomQuantity: z
    .number({ message: 'Ingresa una cantidad valida.' })
    .int('Debe ser un numero entero.')
    .min(0, 'La cantidad debe ser 0 o mayor.'),
  description: z.string().optional(),
});

type CinemaFormValues = z.infer<typeof cinemaSchema>;

export function AdminCinemasPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.pushToast);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCinema, setEditingCinema] = useState<Cinema | null>(null);
  const [selectedFormatIds, setSelectedFormatIds] = useState<number[]>([]);
  const [cinemaToDelete, setCinemaToDelete] = useState<Cinema | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const cinemasQuery = useQuery({
    queryKey: ['admin-cinemas'],
    queryFn: () => container.cinemas.getAll.execute(),
  });

  const formatsQuery = useQuery({
    queryKey: ['admin-formats'],
    queryFn: () => container.formats.manage.getAll(),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CinemaFormValues>({
    resolver: zodResolver(cinemaSchema),
    defaultValues: {
      name: '',
      img: '',
      address: '',
      secondAddress: '',
      city: '',
      latitude: '',
      longitude: '',
      roomQuantity: 0,
      description: '',
    },
  });

  function openCreate() {
    setEditingCinema(null);
    setSelectedFormatIds([]);
    setFormError(null);
    reset({
      name: '',
      img: '',
      address: '',
      secondAddress: '',
      city: '',
      latitude: '',
      longitude: '',
      roomQuantity: 0,
      description: '',
    });
    setModalOpen(true);
  }

  function openEdit(cinema: Cinema) {
    setEditingCinema(cinema);
    setSelectedFormatIds(cinema.formats.map((f) => f.id));
    setFormError(null);
    reset({
      name: cinema.name,
      img: cinema.img ?? '',
      address: cinema.address,
      secondAddress: cinema.secondAddress ?? '',
      city: cinema.city,
      latitude: cinema.latitude !== null ? String(cinema.latitude) : '',
      longitude: cinema.longitude !== null ? String(cinema.longitude) : '',
      roomQuantity: cinema.roomQuantity,
      description: cinema.description ?? '',
    });
    setModalOpen(true);
  }

  function toggleFormat(id: number) {
    setSelectedFormatIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  async function onSubmit(values: CinemaFormValues) {
    setFormError(null);
    const lat = values.latitude?.trim() ? Number(values.latitude) : null;
    const lng = values.longitude?.trim() ? Number(values.longitude) : null;

    const payload = {
      name: values.name,
      img: values.img ?? null,
      address: values.address,
      secondAddress: values.secondAddress ?? null,
      city: values.city,
      latitude: lat !== null && Number.isFinite(lat) ? lat : null,
      longitude: lng !== null && Number.isFinite(lng) ? lng : null,
      formatIds: selectedFormatIds,
      roomQuantity: values.roomQuantity,
      description: values.description ?? null,
    };

    try {
      const msg = editingCinema
        ? await container.cinemas.save.update(editingCinema.id, payload)
        : await container.cinemas.save.create(payload);

      await queryClient.invalidateQueries({ queryKey: ['admin-cinemas'] });
      await queryClient.invalidateQueries({ queryKey: ['cinemas'] });
      pushToast({ variant: 'success', title: 'Cine guardado', description: msg });
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof AppError ? err.message : 'No pudimos guardar el cine.');
    }
  }

  async function confirmDelete() {
    if (!cinemaToDelete) return;
    try {
      const msg = await container.cinemas.save.delete(cinemaToDelete.id);
      await queryClient.invalidateQueries({ queryKey: ['admin-cinemas'] });
      await queryClient.invalidateQueries({ queryKey: ['cinemas'] });
      pushToast({ variant: 'info', title: 'Cine eliminado', description: msg });
      setCinemaToDelete(null);
    } catch (err) {
      pushToast({
        variant: 'error',
        title: 'No se pudo eliminar',
        description: err instanceof AppError ? err.message : 'Error al eliminar el cine.',
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Cines</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Administra sedes, ubicaciones y formatos habilitados por complejo.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus size={18} aria-hidden="true" />
          <span>Nuevo cine</span>
        </Button>
      </div>

      {cinemasQuery.isPending ? <LoadingState label="Cargando cines..." /> : null}
      {cinemasQuery.isError ? (
        <ErrorState
          message={
            cinemasQuery.error instanceof AppError
              ? cinemasQuery.error.message
              : 'Error cargando cines.'
          }
          onRetry={() => void cinemasQuery.refetch()}
        />
      ) : null}

      {cinemasQuery.isSuccess && cinemasQuery.data.length === 0 ? (
        <EmptyState
          title="Sin cines registrados"
          description="Agrega el primer complejo para crear salas y funciones."
        />
      ) : null}

      {cinemasQuery.isSuccess && cinemasQuery.data.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {cinemasQuery.data.map((cinema) => (
            <Card key={cinema.id} className="flex flex-col justify-between gap-4 p-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="neutral">{cinema.city}</Badge>
                  <span className="tabular-nums text-xs text-[var(--text-secondary)]">
                    {cinema.roomQuantity} salas
                  </span>
                </div>
                <h2 className="font-display text-xl font-bold">{cinema.name}</h2>
                <p className="text-sm text-[var(--text-secondary)]">{cinema.address}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {cinema.formats.map((f) => (
                    <Badge key={f.id} tone="neutral" className="tabular-nums">
                      {f.name} ({Money.pen(f.price).format()})
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
                <Button variant="secondary" size="sm" onClick={() => openEdit(cinema)}>
                  <PencilSimple size={15} aria-hidden="true" />
                  <span>Editar</span>
                </Button>
                <Button variant="danger" size="sm" onClick={() => setCinemaToDelete(cinema)}>
                  <Trash size={15} aria-hidden="true" />
                  <span>Eliminar</span>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : null}

      <ModalDialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editingCinema ? `Editar: ${editingCinema.name}` : 'Crear cine'}
        maxWidthClass="max-w-2xl"
      >
        {formError ? (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-[var(--status-error-fg)]/40 bg-[var(--status-error-bg)] p-3 text-sm font-medium text-[var(--status-error-fg)]"
          >
            {formError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Nombre" required error={errors.name?.message} {...register('name')} />
            <Input label="Ciudad" required error={errors.city?.message} {...register('city')} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Direccion"
              required
              error={errors.address?.message}
              {...register('address')}
            />
            <Input label="Referencia / Segunda direccion" {...register('secondAddress')} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Cantidad de salas"
              type="number"
              required
              error={errors.roomQuantity?.message}
              {...register('roomQuantity', { valueAsNumber: true })}
            />
            <Input label="Latitud (opcional)" {...register('latitude')} />
            <Input label="Longitud (opcional)" {...register('longitude')} />
          </div>

          <Input label="URL de imagen (opcional)" {...register('img')} />
          <Textarea label="Descripcion (opcional)" {...register('description')} />

          <div className="space-y-2">
            <p className="text-sm font-medium text-[var(--text-primary)]">Formatos disponibles</p>
            <div className="flex flex-wrap gap-3">
              {(formatsQuery.data ?? []).map((format) => (
                <label
                  key={format.id}
                  className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={selectedFormatIds.includes(format.id)}
                    onChange={() => toggleFormat(format.id)}
                    className="h-4 w-4"
                  />
                  <span>
                    {format.name} ({Money.pen(format.price).format()})
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" isLoading={isSubmitting} loadingLabel="Guardando...">
              {editingCinema ? 'Guardar cambios' : 'Crear cine'}
            </Button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={Boolean(cinemaToDelete)}
        onOpenChange={(open) => {
          if (!open) setCinemaToDelete(null);
        }}
        title="Eliminar cine"
        description={
          cinemaToDelete
            ? `¿Seguro que deseas eliminar ${cinemaToDelete.name}?`
            : undefined
        }
      >
        <div className="mt-4 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setCinemaToDelete(null)}>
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
