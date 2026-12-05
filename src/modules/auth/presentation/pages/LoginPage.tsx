import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { z } from 'zod';
import { container } from '@/app/di/container';
import { AppError } from '@/shared/domain/errors/AppError';
import { env } from '@/shared/infrastructure/config/env';
import { Button } from '@/shared/presentation/components/Button';
import { Card } from '@/shared/presentation/components/Card';
import { Input } from '@/shared/presentation/components/Input';
import { useToastStore } from '@/shared/presentation/stores/toastStore';
import { useAuthStore } from '../stores/authStore';

const loginSchema = z.object({
  email: z.string().trim().email('Ingresa un correo electronico valido.'),
  password: z.string().min(1, 'Ingresa tu contrasena.'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const redirectTarget = searchParams.get('redirect') || '/';
  const navigate = useNavigate();
  const setSessionTokens = useAuthStore((s) => s.setSessionTokens);
  const pushToast = useToastStore((s) => s.pushToast);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(values: LoginFormValues) {
    setServerError(null);
    try {
      const tokens = await container.auth.login.execute(values);
      setSessionTokens(tokens);
      pushToast({
        variant: 'success',
        title: 'Bienvenido de vuelta',
        description: 'Tu sesion se inicio correctamente.',
      });
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      const appErr = err instanceof AppError ? err : null;
      setServerError(appErr?.message ?? 'No fue posible iniciar sesion.');
    }
  }

  return (
    <div className="mx-auto max-w-md py-6">
      <Card className="p-6 sm:p-8">
        <div className="mb-6 space-y-2">
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            Iniciar sesion
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Accede para reservar butacas, consultar tus entradas o gestionar pagos.
          </p>
        </div>

        {serverError ? (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-[var(--status-error-fg)]/40 bg-[var(--status-error-bg)] p-3.5 text-sm font-medium text-[var(--status-error-fg)]"
          >
            {serverError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Input
            label="Correo electronico"
            type="email"
            autoComplete="email"
            required
            placeholder="nombre@correo.com"
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
            label="Contrasena"
            type="password"
            autoComplete="current-password"
            required
            error={errors.password?.message}
            {...register('password')}
          />

          <Button type="submit" className="w-full" isLoading={isSubmitting} loadingLabel="Ingresando...">
            Ingresar a mi cuenta
          </Button>
        </form>

        <div className="my-6 flex items-center gap-3">
          <span className="h-px flex-1 bg-[var(--border-subtle)]" aria-hidden="true" />
          <span className="text-xs font-medium text-[var(--text-secondary)]">O continua con</span>
          <span className="h-px flex-1 bg-[var(--border-subtle)]" aria-hidden="true" />
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <a
            href={`${env.apiBaseUrl}/oauth2/authorization/google`}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            Google
          </a>
          <a
            href={`${env.apiBaseUrl}/oauth2/authorization/facebook`}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            Facebook
          </a>
        </div>

        <div className="mt-6 space-y-2 border-t border-[var(--border-subtle)] pt-4 text-sm text-[var(--text-secondary)]">
          <p>
            ¿Aun no tienes cuenta?{' '}
            <Link to="/auth/register" className="font-semibold text-[var(--accent-text)] hover:underline">
              Registrate aqui
            </Link>
          </p>
          <p>
            ¿Necesitas verificar tu correo?{' '}
            <Link to="/auth/verify-email" className="font-semibold text-[var(--accent-text)] hover:underline">
              Ingresar codigo OTP
            </Link>
          </p>
        </div>
      </Card>
    </div>
  );
}
