import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from '@phosphor-icons/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { container } from '@/app/di/container';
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
import { useToastStore } from '@/shared/presentation/stores/toastStore';

const adminUserSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio.'),
  lastName: z.string().trim().min(1, 'El apellido es obligatorio.'),
  email: z.string().trim().email('Ingresa un correo electronico valido.'),
  password: z
    .string()
    .min(8, 'La contrasena debe tener al menos 8 caracteres.')
    .max(72, 'La contrasena no puede superar 72 caracteres.'),
});

type AdminUserFormValues = z.infer<typeof adminUserSchema>;

export function AdminUsersPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.pushToast);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedRoles, setSelectedRoles] = useState<string[]>(['USER']);
  const [formError, setFormError] = useState<string | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const usersQuery = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => container.users.getAll.execute(),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AdminUserFormValues>({
    resolver: zodResolver(adminUserSchema),
  });

  function toggleRole(role: string) {
    setSelectedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
    );
  }

  async function onSubmit(values: AdminUserFormValues) {
    setFormError(null);
    if (selectedRoles.length === 0) {
      setFormError('Selecciona al menos un rol.');
      return;
    }

    try {
      const msg = await container.users.createAdmin.execute({
        ...values,
        roles: selectedRoles,
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      pushToast({ variant: 'success', title: 'Usuario creado', description: msg });
      reset();
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof AppError ? err.message : 'No pudimos crear el usuario.');
    }
  }

  async function handleToggleStatus(id: string) {
    setBusyUserId(id);
    try {
      const msg = await container.users.toggleStatus.execute(id);
      await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      pushToast({ variant: 'info', title: 'Estado actualizado', description: msg });
    } catch (err) {
      pushToast({
        variant: 'error',
        title: 'No se pudo cambiar el estado',
        description: err instanceof AppError ? err.message : 'Error al actualizar estado.',
      });
    } finally {
      setBusyUserId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Usuarios</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Administra cuentas, roles y estado de activacion. Desactivar una cuenta revoca sus
            sesiones.
          </p>
        </div>
        <Button
          onClick={() => {
            setFormError(null);
            setSelectedRoles(['USER']);
            reset();
            setModalOpen(true);
          }}
        >
          <Plus size={18} aria-hidden="true" />
          <span>Nuevo usuario</span>
        </Button>
      </div>

      {usersQuery.isPending ? <LoadingState label="Cargando usuarios..." /> : null}
      {usersQuery.isError ? (
        <ErrorState
          message={
            usersQuery.error instanceof AppError
              ? usersQuery.error.message
              : 'Error cargando usuarios.'
          }
          onRetry={() => void usersQuery.refetch()}
        />
      ) : null}

      {usersQuery.isSuccess && usersQuery.data.length === 0 ? (
        <EmptyState title="Sin usuarios registrados" description="No se encontraron usuarios." />
      ) : null}

      {usersQuery.isSuccess && usersQuery.data.length > 0 ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Nombre</th>
                  <th className="px-4 py-3">Correo</th>
                  <th className="px-4 py-3">Roles</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {usersQuery.data.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-semibold">
                      {u.name} {u.lastName}
                    </td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">{u.email}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {u.roles.map((r) => (
                          <Badge key={r} tone={r === 'ADMIN' ? 'accent' : 'neutral'}>
                            {r}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge tone={u.isActive ? 'success' : 'error'}>
                          {u.isActive ? 'Activo' : 'Inactivo'}
                        </Badge>
                        <Badge tone={u.isVerified ? 'success' : 'warning'}>
                          {u.isVerified ? 'Verificado' : 'Sin verificar'}
                        </Badge>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant={u.isActive ? 'danger' : 'secondary'}
                        size="sm"
                        isLoading={busyUserId === u.id}
                        onClick={() => handleToggleStatus(u.id)}
                      >
                        {u.isActive ? 'Desactivar' : 'Activar'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      <ModalDialog open={modalOpen} onOpenChange={setModalOpen} title="Crear usuario">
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
            <Input
              label="Apellido"
              required
              error={errors.lastName?.message}
              {...register('lastName')}
            />
          </div>
          <Input
            label="Correo"
            type="email"
            required
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Contrasena"
            type="password"
            required
            hint="Entre 8 y 72 caracteres."
            error={errors.password?.message}
            {...register('password')}
          />

          <div className="space-y-2">
            <p className="text-sm font-medium">Roles</p>
            <div className="flex gap-4">
              {(['USER', 'ADMIN'] as const).map((role) => (
                <label key={role} className="inline-flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={selectedRoles.includes(role)}
                    onChange={() => toggleRole(role)}
                    className="h-4 w-4"
                  />
                  <span>{role}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" isLoading={isSubmitting} loadingLabel="Creando...">
              Crear usuario
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
