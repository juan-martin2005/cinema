import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { container } from '@/app/di/container';
import type { Cinema } from '@/modules/cinemas/domain/entities/Cinema';
import { AppError } from '@/shared/domain/errors/AppError';
import { Money } from '@/shared/domain/value-objects/Money';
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
import { Textarea } from '@/shared/presentation/components/Textarea';
import { useToastStore } from '@/shared/presentation/stores/toastStore';
import {
  optionalCoordinateSchema,
  optionalHttpUrlSchema,
} from '@/shared/presentation/validation/formValidators';

const cinemaSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres.')
    .max(255, 'El nombre no puede superar los 255 caracteres.'),
  img: optionalHttpUrlSchema,
  address: z
    .string()
    .trim()
    .min(5, 'La direccion debe tener al menos 5 caracteres.')
    .max(255, 'La direccion no puede superar los 255 caracteres.'),
  secondAddress: z
    .string()
    .trim()
    .max(255, 'La referencia no puede superar los 255 caracteres.')
    .optional(),
  city: z
    .string()
    .trim()
    .min(2, 'La ciudad debe tener al menos 2 caracteres.')
    .max(255, 'La ciudad no puede superar los 255 caracteres.'),
  latitude: optionalCoordinateSchema(-90, 90, 'La latitud'),
  longitude: optionalCoordinateSchema(-180, 180, 'La longitud'),
  roomQuantity: z
    .number({ message: 'Ingresa una cantidad valida.' })
    .int('Debe ser un numero entero.')
    .min(0, 'La cantidad debe ser 0 o mayor.')
    .max(50, 'La cantidad no puede superar 50 salas.'),
  description: z
    .string()
    .trim()
    .max(1000, 'La descripcion no puede superar los 1000 caracteres.')
    .optional(),
});

type CinemaFormValues = z.infer<typeof cinemaSchema>;

export function AdminCinemasPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.pushToast);

  const [searchFilter, setSearchFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCinema, setEditingCinema] = useState<Cinema | null>(null);
  const [selectedFormatIds, setSelectedFormatIds] = useState<number[]>([]);
  const [cinemaToDelete, setCinemaToDelete] = useState<Cinema | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const cinemasQuery = useQuery({
    queryKey: ['admin-cinemas'],
    queryFn: () => container.cinemas.getAll.execute(),
  });

  const formatsQuery = useQuery({
    queryKey: ['admin-formats'],
    queryFn: () => container.formats.manage.getAll(),
  });

  const filteredCinemas = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    const list = cinemasQuery.data ?? [];
    if (!q) return list;
    return list.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q),
    );
  }, [cinemasQuery.data, searchFilter]);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CinemaFormValues>({
    resolver: zodResolver(cinemaSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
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

  const watchedImg = useWatch({ control, name: 'img', defaultValue: '' });
  const validPreviewUrl = useMemo(() => {
    const trimmed = watchedImg?.trim() ?? '';
    if (!trimmed) return null;
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : null;
    } catch {
      return null;
    }
  }, [watchedImg]);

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
    const lat = values.latitude.trim() ? Number(values.latitude) : null;
    const lng = values.longitude.trim() ? Number(values.longitude) : null;

    const payload = {
      name: values.name,
      img: values.img.trim() || null,
      address: values.address,
      secondAddress: values.secondAddress?.trim() || null,
      city: values.city,
      latitude: lat !== null && Number.isFinite(lat) ? lat : null,
      longitude: lng !== null && Number.isFinite(lng) ? lng : null,
      formatIds: selectedFormatIds,
      roomQuantity: values.roomQuantity,
      description: values.description?.trim() || null,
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
    setIsDeleting(true);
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
      setCinemaToDelete(null);
    } finally {
      setIsDeleting(false);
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

      {cinemasQuery.isSuccess && cinemasQuery.data.length > 0 ? (
        <Card className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-end">
          <div className="w-full max-w-md">
            <Input
              label="Buscar cine por nombre, ciudad o direccion"
              placeholder="Ejemplo: Lima, San Miguel..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
            />
          </div>
          <span className="tabular-nums text-xs text-[var(--text-secondary)]">
            Mostrando {filteredCinemas.length} de {cinemasQuery.data.length} sedes
          </span>
        </Card>
      ) : null}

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

      {cinemasQuery.isSuccess && filteredCinemas.length === 0 ? (
        <EmptyState
          title="No hay cines para mostrar"
          description={
            cinemasQuery.data.length === 0
              ? 'Agrega el primer complejo para crear salas y funciones.'
              : 'Limpia el buscador para ver todas las sedes registradas.'
          }
          action={
            searchFilter ? (
              <Button variant="secondary" onClick={() => setSearchFilter('')}>
                Ver todos los cines
              </Button>
            ) : undefined
          }
        />
      ) : null}

      {cinemasQuery.isSuccess && filteredCinemas.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredCinemas.map((cinema) => (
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
            <Input
              label="Referencia / Segunda direccion"
              error={errors.secondAddress?.message}
              {...register('secondAddress')}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Cantidad de salas"
              type="number"
              min={0}
              max={50}
              required
              error={errors.roomQuantity?.message}
              {...register('roomQuantity', { valueAsNumber: true })}
            />
            <Input
              label="Latitud (opcional)"
              placeholder="-12.0464"
              error={errors.latitude?.message}
              {...register('latitude')}
            />
            <Input
              label="Longitud (opcional)"
              placeholder="-77.0428"
              error={errors.longitude?.message}
              {...register('longitude')}
            />
          </div>

          <Input
            label="URL de imagen (opcional)"
            type="url"
            placeholder="https://..."
            error={errors.img?.message}
            {...register('img')}
          />
          {validPreviewUrl ? (
            <div className="aspect-[16/9] max-w-xs overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
              <img
                src={validPreviewUrl}
                alt="Vista previa de la sede"
                className="h-full w-full object-cover"
              />
            </div>
          ) : null}
          <Textarea
            label="Descripcion (opcional)"
            error={errors.description?.message}
            {...register('description')}
          />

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

      <ConfirmDialog
        open={Boolean(cinemaToDelete)}
        onOpenChange={(open) => {
          if (!open) setCinemaToDelete(null);
        }}
        tone="danger"
        title="Eliminar complejo de cine"
        description={
          cinemaToDelete
            ? `Vas a eliminar definitivamente la sede ${cinemaToDelete.name}.`
            : 'Vas a eliminar esta sede.'
        }
        details={[
          'Se perdera la configuracion del complejo y su asociacion con formatos.',
          'Si existen salas o funciones activas asociadas, el backend rechazara la operacion.',
          'Esta accion no se puede deshacer.',
        ]}
        confirmLabel="Si, eliminar cine"
        cancelLabel="Cancelar"
        isLoading={isDeleting}
        loadingLabel="Eliminando..."
        onConfirm={confirmDelete}
      />
    </div>
  );
}
