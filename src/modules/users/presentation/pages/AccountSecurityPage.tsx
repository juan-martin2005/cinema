import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import { container } from '@/app/di/container';
import { OAuthProviderButtons } from '@/modules/auth/presentation/components/OAuthProviderButtons';
import { useAuthStore } from '@/modules/auth/presentation/stores/authStore';
import { AppError } from '@/shared/domain/errors/AppError';
import { env } from '@/shared/infrastructure/config/env';
import { Badge } from '@/shared/presentation/components/Badge';
import { Button } from '@/shared/presentation/components/Button';
import { Card } from '@/shared/presentation/components/Card';
import { ConfirmDialog } from '@/shared/presentation/components/ConfirmDialog';
import { PasswordInput } from '@/shared/presentation/components/PasswordInput';
import { useToastStore } from '@/shared/presentation/stores/toastStore';
import { strongPasswordSchema } from '@/shared/presentation/validation/formValidators';

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Ingresa tu contrasena actual.'),
    newPassword: strongPasswordSchema,
    confirmNewPassword: z.string().min(1, 'Confirma tu nueva contrasena.'),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: 'Las contrasenas nuevas no coinciden.',
    path: ['confirmNewPassword'],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'La nueva contrasena debe ser distinta a la actual.',
    path: ['newPassword'],
  });

type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

export function AccountSecurityPage() {
  const { user, clearSession } = useAuthStore();
  const pushToast = useToastStore((s) => s.pushToast);
  const navigate = useNavigate();

  const [serverError, setServerError] = useState<string | null>(null);
  const [pendingPasswordValues, setPendingPasswordValues] = useState<ChangePasswordValues | null>(
    null,
  );
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [providerToLink, setProviderToLink] = useState<'google' | 'facebook' | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmNewPassword: '',
    },
  });

  const newPasswordValue = useWatch({ control, name: 'newPassword', defaultValue: '' });

  function onRequestPasswordChange(values: ChangePasswordValues) {
    setServerError(null);
    setPendingPasswordValues(values);
  }

  async function handleConfirmPasswordChange() {
    if (!pendingPasswordValues) return;
    setIsUpdatingPassword(true);
    setServerError(null);
    try {
      const msg = await container.users.changePassword.execute(pendingPasswordValues);
      setPendingPasswordValues(null);
      reset();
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
      setPendingPasswordValues(null);
    } finally {
      setIsUpdatingPassword(false);
    }
  }

  function handleConfirmLinkProvider() {
    if (!providerToLink) return;
    const targetUrl = `${env.apiBaseUrl}/oauth2/authorization/${providerToLink}`;
    setProviderToLink(null);
    window.location.assign(targetUrl);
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

        <form onSubmit={handleSubmit(onRequestPasswordChange)} noValidate className="mt-5 space-y-4">
          <PasswordInput
            label="Contrasena actual"
            autoComplete="current-password"
            required
            error={errors.currentPassword?.message}
            {...register('currentPassword')}
          />

          <PasswordInput
            label="Nueva contrasena"
            autoComplete="new-password"
            required
            showRequirements
            currentValue={newPasswordValue}
            error={errors.newPassword?.message}
            {...register('newPassword')}
          />

          <PasswordInput
            label="Confirmar nueva contrasena"
            autoComplete="new-password"
            required
            error={errors.confirmNewPassword?.message}
            {...register('confirmNewPassword')}
          />

          <Button type="submit" isLoading={isUpdatingPassword} loadingLabel="Guardando...">
            Actualizar contrasena
          </Button>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
          Vincular acceso externo
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Conecta Google o Facebook a esta cuenta iniciando el flujo mientras mantienes tu sesion
          activa.
        </p>
        <div className="mt-4">
          <OAuthProviderButtons mode="link" onSelectProvider={(p) => setProviderToLink(p)} />
        </div>
      </Card>

      <ConfirmDialog
        open={Boolean(pendingPasswordValues)}
        onOpenChange={(open) => {
          if (!open) setPendingPasswordValues(null);
        }}
        tone="security"
        confirmVariant="danger"
        title="Confirmar cambio de contrasena"
        description="Esta accion actualizara tu clave de acceso y cerrara todas tus sesiones activas."
        details={[
          'Se revocaran todas las sesiones abiertas en otros navegadores o dispositivos.',
          'Al finalizar, deberas volver a iniciar sesion con tu nueva contrasena.',
        ]}
        confirmLabel="Si, actualizar contrasena"
        cancelLabel="Cancelar"
        isLoading={isUpdatingPassword}
        loadingLabel="Actualizando..."
        onConfirm={handleConfirmPasswordChange}
      />

      <ConfirmDialog
        open={Boolean(providerToLink)}
        onOpenChange={(open) => {
          if (!open) setProviderToLink(null);
        }}
        tone="security"
        title={
          providerToLink === 'google'
            ? 'Vincular cuenta de Google'
            : 'Vincular cuenta de Facebook'
        }
        description="Te redirigiremos al proveedor externo para autorizar la vinculacion con tu perfil."
        details={[
          'Asegurate de autorizar una cuenta externa que utilice el mismo correo verificado.',
          'Solo completa el proceso si reconoces este dispositivo y navegador.',
        ]}
        confirmLabel="Continuar al proveedor"
        cancelLabel="Cancelar"
        onConfirm={handleConfirmLinkProvider}
      />
    </div>
  );
}
