import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import { container } from '@/app/di/container';
import { useAuthStore } from '@/modules/auth/presentation/stores/authStore';
import { AppError } from '@/shared/domain/errors/AppError';
import { env } from '@/shared/infrastructure/config/env';
import { Badge } from '@/shared/presentation/components/Badge';
import { Button } from '@/shared/presentation/components/Button';
import { Card } from '@/shared/presentation/components/Card';
import { Input } from '@/shared/presentation/components/Input';
import { useToastStore } from '@/shared/presentation/stores/toastStore';

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Ingresa tu contrasena actual.'),
    newPassword: z
      .string()
      .min(8, 'La nueva contrasena debe tener al menos 8 caracteres.')
      .max(72, 'La nueva contrasena no puede superar los 72 caracteres.'),
    confirmNewPassword: z.string().min(1, 'Confirma tu nueva contrasena.'),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: 'Las contrasenas nuevas no coinciden.',
    path: ['confirmNewPassword'],
  });

type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

export function AccountSecurityPage() {
  const { user, clearSession } = useAuthStore();
  const pushToast = useToastStore((s) => s.pushToast);
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
  });

  async function onSubmit(values: ChangePasswordValues) {
    setServerError(null);
    try {
      const msg = await container.users.changePassword.execute(values);
      clearSession();
      pushToast({
        variant: 'success',
        title: 'Contrasena actualizada',
        description: `${msg} Por seguridad, inicia sesion nuevamente.`,
      });
      navigate('/auth/login', { replace: true });
    } catch (err) {
      const appErr = err instanceof AppError ? err : null;
      setServerError(appErr?.message ?? 'No fue posible actualizar la contrasena.');
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          Seguridad de cuenta
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Gestiona tu contrasena y metodos de acceso vinculados.
        </p>
      </div>

      {user ? (
        <Card className="p-6">
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Perfil autenticado
          </h2>
          <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-[var(--text-secondary)]">Nombre completo</dt>
              <dd className="font-medium text-[var(--text-primary)]">
                {user.name} {user.lastName}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--text-secondary)]">Correo</dt>
              <dd className="font-medium text-[var(--text-primary)]">{user.email}</dd>
            </div>
            <div>
              <dt className="text-[var(--text-secondary)]">Estado de verificacion</dt>
              <dd className="mt-1">
                <Badge tone={user.verified ? 'success' : 'warning'}>
                  {user.verified ? 'Verificado' : 'Pendiente'}
                </Badge>
              </dd>
            </div>
            <div>
              <dt className="text-[var(--text-secondary)]">Roles asignados</dt>
              <dd className="mt-1 flex flex-wrap gap-1.5">
                {user.roles.map((role) => (
                  <Badge key={role} tone="neutral">
                    {role}
                  </Badge>
                ))}
              </dd>
            </div>
          </dl>
        </Card>
      ) : null}

      <Card className="p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
          Cambiar contrasena
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Al cambiar tu contrasena se cerraran todas tus sesiones activas en todos los dispositivos.
        </p>

        {serverError ? (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-[var(--status-error-fg)]/40 bg-[var(--status-error-bg)] p-3.5 text-sm font-medium text-[var(--status-error-fg)]"
          >
            {serverError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-4">
          <Input
            label="Contrasena actual"
            type="password"
            autoComplete="current-password"
            required
            error={errors.currentPassword?.message}
            {...register('currentPassword')}
          />

          <Input
            label="Nueva contrasena"
            type="password"
            autoComplete="new-password"
            required
            hint="Entre 8 y 72 caracteres."
            error={errors.newPassword?.message}
            {...register('newPassword')}
          />

          <Input
            label="Confirmar nueva contrasena"
            type="password"
            autoComplete="new-password"
            required
            error={errors.confirmNewPassword?.message}
            {...register('confirmNewPassword')}
          />

          <Button type="submit" isLoading={isSubmitting} loadingLabel="Guardando...">
            Actualizar contrasena
          </Button>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
          Vincular acceso externo
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Conecta Google o Facebook a esta cuenta iniciando el flujo mientras mantienes tu sesion activa.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a
            href={`${env.apiBaseUrl}/oauth2/authorization/google`}
            className="inline-flex min-h-11 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            Vincular con Google
          </a>
          <a
            href={`${env.apiBaseUrl}/oauth2/authorization/facebook`}
            className="inline-flex min-h-11 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            Vincular con Facebook
          </a>
        </div>
      </Card>
    </div>
  );
}
