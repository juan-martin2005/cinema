import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { container } from '@/app/di/container';
import type { Format } from '@/modules/cinemas/domain/entities/Cinema';
import { AppError } from '@/shared/domain/errors/AppError';
import { Money } from '@/shared/domain/value-objects/Money';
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
import { useToastStore } from '@/shared/presentation/stores/toastStore';

const formatSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres.')
    .max(255, 'El nombre no puede superar los 255 caracteres.'),
  price: z
    .number({ message: 'Ingresa un precio valido.' })
    .positive('El precio debe ser mayor a 0.')
    .max(1000, 'El precio no puede superar S/ 1,000.00.')
    .refine(
      (val) => Math.abs(val * 100 - Math.round(val * 100)) < 1e-6,
      'El precio admite como maximo 2 decimales.',
    ),
});

type FormatFormValues = z.infer<typeof formatSchema>;

export function AdminFormatsPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.pushToast);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingFormat, setEditingFormat] = useState<Format | null>(null);
  const [formatToDelete, setFormatToDelete] = useState<Format | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const formatsQuery = useQuery({
    queryKey: ['admin-formats'],
    queryFn: () => container.formats.manage.getAll(),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormatFormValues>({
    resolver: zodResolver(formatSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: { name: '', price: 18 },
  });

  function openCreate() {
    setEditingFormat(null);
    setFormError(null);
    reset({ name: '', price: 18 });
    setModalOpen(true);
  }

  function openEdit(format: Format) {
    setEditingFormat(format);
    setFormError(null);
    reset({ name: format.name, price: format.price });
    setModalOpen(true);
  }

  async function onSubmit(values: FormatFormValues) {
    setFormError(null);
    try {
      const msg = editingFormat
        ? await container.formats.manage.update(editingFormat.id, values)
        : await container.formats.manage.create(values);

      await queryClient.invalidateQueries({ queryKey: ['admin-formats'] });
      pushToast({ variant: 'success', title: 'Formato guardado', description: msg });
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof AppError ? err.message : 'No pudimos guardar el formato.');
    }
  }

  async function confirmDelete() {
    if (!formatToDelete) return;
    setIsDeleting(true);
    try {
      const msg = await container.formats.manage.delete(formatToDelete.id);
      await queryClient.invalidateQueries({ queryKey: ['admin-formats'] });
      pushToast({ variant: 'info', title: 'Formato eliminado', description: msg });
      setFormatToDelete(null);
    } catch (err) {
      pushToast({
        variant: 'error',
        title: 'No se pudo eliminar',
        description: err instanceof AppError ? err.message : 'Error al eliminar el formato.',
      });
      setFormatToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Formatos</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Configura las tarifas base por proyeccion en soles (PEN).
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus size={18} aria-hidden="true" />
          <span>Nuevo formato</span>
        </Button>
      </div>

      {formatsQuery.isPending ? <LoadingState label="Cargando formatos..." /> : null}
      {formatsQuery.isError ? (
        <ErrorState
          message={
            formatsQuery.error instanceof AppError
              ? formatsQuery.error.message
              : 'Error cargando formatos.'
          }
          onRetry={() => void formatsQuery.refetch()}
        />
      ) : null}

      {formatsQuery.isSuccess && formatsQuery.data.length === 0 ? (
        <EmptyState
          title="Sin formatos registrados"
          description="Crea formatos como 2D Estandar, 3D Digital o IMAX Laser."
        />
      ) : null}

      {formatsQuery.isSuccess && formatsQuery.data.length > 0 ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Nombre</th>
                  <th className="px-4 py-3">Tarifa base (PEN)</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {formatsQuery.data.map((format) => (
                  <tr key={format.id}>
                    <td className="px-4 py-3 font-semibold">{format.name}</td>
                    <td className="tabular-nums px-4 py-3">{Money.pen(format.price).format()}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <Button variant="secondary" size="sm" onClick={() => openEdit(format)}>
                          <PencilSimple size={15} aria-hidden="true" />
                          <span>Editar</span>
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setFormatToDelete(format)}
                        >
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
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editingFormat ? `Editar: ${editingFormat.name}` : 'Crear formato'}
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
          <Input label="Nombre" required error={errors.name?.message} {...register('name')} />
          <Input
            label="Precio en PEN"
            type="number"
            step="0.01"
            min="0.01"
            max="1000"
            required
            error={errors.price?.message}
            {...register('price', { valueAsNumber: true })}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" isLoading={isSubmitting} loadingLabel="Guardando...">
              {editingFormat ? 'Guardar cambios' : 'Crear formato'}
            </Button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(formatToDelete)}
        onOpenChange={(open) => {
          if (!open) setFormatToDelete(null);
        }}
        tone="danger"
        title="Eliminar formato de proyeccion"
        description={
          formatToDelete
            ? `Vas a eliminar definitivamente el formato ${formatToDelete.name}.`
            : 'Vas a eliminar este formato.'
        }
        details={[
          'Los cines y funciones que dependan de este formato pueden impedir la eliminacion.',
          'Esta accion no se puede deshacer.',
        ]}
        confirmLabel="Si, eliminar formato"
        cancelLabel="Cancelar"
        isLoading={isDeleting}
        loadingLabel="Eliminando..."
        onConfirm={confirmDelete}
      />
    </div>
  );
}
