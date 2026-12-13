import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { container } from '@/app/di/container';
import { useAuthStore } from '@/modules/auth/presentation/stores/authStore';
import type { UserProfile } from '@/modules/users/domain/entities/UserProfile';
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
import { PasswordInput } from '@/shared/presentation/components/PasswordInput';
import { Select } from '@/shared/presentation/components/Select';
import { useToastStore } from '@/shared/presentation/stores/toastStore';
import {
  emailSchema,
  personNameSchema,
  strongPasswordSchema,
} from '@/shared/presentation/validation/formValidators';

const adminUserSchema = z.object({
  name: personNameSchema('El nombre'),
  lastName: personNameSchema('El apellido'),
  email: emailSchema,
  password: strongPasswordSchema,
});

type AdminUserFormValues = z.infer<typeof adminUserSchema>;
type RoleFilter = 'ALL' | 'ADMIN' | 'USER';
type StatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

export function AdminUsersPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.pushToast);
  const currentUserEmail = useAuthStore((s) => s.user?.email?.toLowerCase() ?? '');

  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedRoles, setSelectedRoles] = useState<string[]>(['USER']);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [pendingAdminCreate, setPendingAdminCreate] = useState<{
    values: AdminUserFormValues;
    roles: string[];
  } | null>(null);
  const [isCreatingAdmin, setIsCreatingAdmin] = useState(false);

  const [userToToggle, setUserToToggle] = useState<UserProfile | null>(null);
  const [isToggling, setIsToggling] = useState(false);

  const usersQuery = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => container.users.getAll.execute(),
  });

  const filteredUsers = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return (usersQuery.data ?? []).filter((u) => {
      if (query) {
        const fullName = `${u.name} ${u.lastName}`.toLowerCase();
        if (!fullName.includes(query) && !u.email.toLowerCase().includes(query)) {
          return false;
        }
      }
      if (roleFilter !== 'ALL' && !u.roles.includes(roleFilter)) {
        return false;
      }
      if (statusFilter === 'ACTIVE' && !u.isActive) return false;
      if (statusFilter === 'INACTIVE' && u.isActive) return false;
      return true;
    });
  }, [usersQuery.data, searchTerm, roleFilter, statusFilter]);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<AdminUserFormValues>({
    resolver: zodResolver(adminUserSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: {
      name: '',
      lastName: '',
      email: '',
      password: '',
    },
  });

  const passwordValue = useWatch({ control, name: 'password', defaultValue: '' });

  function toggleRole(role: string) {
    setRoleError(null);
    setSelectedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
    );
  }

  async function submitCreateUser(values: AdminUserFormValues, roles: string[]) {
    setFormError(null);
    try {
      const msg = await container.users.createAdmin.execute({
        name: values.name,
        lastName: values.lastName,
        email: values.email,
        password: values.password,
        roles,
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-summary-users'] });
      pushToast({ variant: 'success', title: 'Usuario creado', description: msg });
      reset();
      setPendingAdminCreate(null);
      setModalOpen(false);
    } catch (err) {
      setPendingAdminCreate(null);
      setFormError(err instanceof AppError ? err.message : 'No pudimos crear el usuario.');
    }
  }

  async function onSubmit(values: AdminUserFormValues) {
    setFormError(null);
    setRoleError(null);
    if (selectedRoles.length === 0) {
      setRoleError('Selecciona al menos un rol para la cuenta.');
      return;
    }

    if (selectedRoles.includes('ADMIN')) {
      setPendingAdminCreate({ values, roles: [...selectedRoles] });
      return;
    }

    await submitCreateUser(values, selectedRoles);
  }

  async function handleConfirmAdminCreate() {
    if (!pendingAdminCreate) return;
    setIsCreatingAdmin(true);
    try {
      await submitCreateUser(pendingAdminCreate.values, pendingAdminCreate.roles);
    } finally {
      setIsCreatingAdmin(false);
    }
  }

  async function handleConfirmToggleStatus() {
    if (!userToToggle) return;
    setIsToggling(true);
    try {
      const msg = await container.users.toggleStatus.execute(userToToggle.id);
      await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      pushToast({ variant: 'info', title: 'Estado actualizado', description: msg });
      setUserToToggle(null);
    } catch (err) {
      pushToast({
        variant: 'error',
        title: 'No se pudo cambiar el estado',
        description: err instanceof AppError ? err.message : 'Error al actualizar estado.',
      });
      setUserToToggle(null);
    } finally {
      setIsToggling(false);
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
            setRoleError(null);
            setSelectedRoles(['USER']);
            reset();
            setModalOpen(true);
          }}
        >
          <Plus size={18} aria-hidden="true" />
          <span>Nuevo usuario</span>
        </Button>
      </div>

      {usersQuery.isSuccess && usersQuery.data.length > 0 ? (
        <Card className="space-y-3 p-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Input
              label="Buscar por nombre o correo"
              placeholder="Ejemplo: juan@correo.com..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Select
              label="Filtrar por rol"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as RoleFilter)}
            >
              <option value="ALL">Todos los roles</option>
              <option value="ADMIN">ADMIN</option>
              <option value="USER">USER</option>
            </Select>
            <Select
              label="Filtrar por estado"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            >
              <option value="ALL">Todos</option>
              <option value="ACTIVE">Activos</option>
              <option value="INACTIVE">Inactivos</option>
            </Select>
          </div>
          <p className="tabular-nums text-xs text-[var(--text-secondary)]">
            Mostrando {filteredUsers.length} de {usersQuery.data.length} usuarios
          </p>
        </Card>
      ) : null}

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

      {usersQuery.isSuccess && filteredUsers.length === 0 ? (
        <EmptyState
          title="No hay usuarios con esos filtros"
          description={
            usersQuery.data.length === 0
              ? 'No se encontraron usuarios.'
              : 'Limpia la busqueda o cambia los filtros para ver todas las cuentas.'
          }
          action={
            usersQuery.data.length > 0 ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearchTerm('');
                  setRoleFilter('ALL');
                  setStatusFilter('ALL');
                }}
              >
                Limpiar filtros
              </Button>
            ) : undefined
          }
        />
      ) : null}

      {usersQuery.isSuccess && filteredUsers.length > 0 ? (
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
                {filteredUsers.map((u) => {
                  const isSelf = Boolean(currentUserEmail) && u.email.toLowerCase() === currentUserEmail;
                  return (
                    <tr key={u.id}>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2 font-semibold">
                          <span>
                            {u.name} {u.lastName}
                          </span>
                          {isSelf ? <Badge tone="accent">Tu cuenta</Badge> : null}
                        </div>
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
                          disabled={isSelf}
                          title={
                            isSelf
                              ? 'No puedes desactivar tu propia cuenta mientras tienes sesion activa'
                              : undefined
                          }
                          onClick={() => setUserToToggle(u)}
                        >
                          {u.isActive ? 'Desactivar' : 'Activar'}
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
          <PasswordInput
            label="Contrasena"
            autoComplete="new-password"
            required
            showRequirements
            currentValue={passwordValue}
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
            {roleError ? (
              <p role="alert" className="text-xs font-medium text-[var(--status-error-fg)]">
                {roleError}
              </p>
            ) : null}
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

      <ConfirmDialog
        open={Boolean(pendingAdminCreate)}
        onOpenChange={(open) => {
          if (!open) setPendingAdminCreate(null);
        }}
        tone="security"
        title="Confirmar creacion de administrador"
        description={
          pendingAdminCreate
            ? `Vas a otorgar privilegios de administrador a ${pendingAdminCreate.values.email}.`
            : ''
        }
        details={[
          'El rol ADMIN permite gestionar peliculas, cines, funciones, reservas y cuentas de usuarios.',
          'Verifica que el correo ingresado pertenezca a personal autorizado.',
        ]}
        confirmLabel="Si, crear administrador"
        cancelLabel="Revisar datos"
        isLoading={isCreatingAdmin}
        loadingLabel="Creando..."
        onConfirm={handleConfirmAdminCreate}
      />

      <ConfirmDialog
        open={Boolean(userToToggle)}
        onOpenChange={(open) => {
          if (!open) setUserToToggle(null);
        }}
        tone={userToToggle?.isActive ? 'security' : 'warning'}
        confirmVariant={userToToggle?.isActive ? 'danger' : 'primary'}
        title={
          userToToggle?.isActive
            ? 'Desactivar cuenta de usuario'
            : 'Reactivar cuenta de usuario'
        }
        description={
          userToToggle
            ? userToToggle.isActive
              ? `Vas a desactivar la cuenta ${userToToggle.email}.`
              : `Vas a reactivar el acceso para ${userToToggle.email}.`
            : ''
        }
        details={
          userToToggle?.isActive
            ? [
                'Todas las sesiones activas de este usuario seran revocadas de inmediato.',
                'No podra iniciar sesion ni realizar nuevas reservas hasta ser reactivado.',
              ]
            : ['El usuario podra volver a iniciar sesion si su correo esta verificado.']
        }
        confirmLabel={userToToggle?.isActive ? 'Si, desactivar cuenta' : 'Si, reactivar cuenta'}
        cancelLabel="Cancelar"
        isLoading={isToggling}
        loadingLabel="Actualizando..."
        onConfirm={handleConfirmToggleStatus}
      />
    </div>
  );
}
