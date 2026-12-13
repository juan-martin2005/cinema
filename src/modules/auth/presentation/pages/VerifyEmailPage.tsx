import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { z } from 'zod';
import { container } from '@/app/di/container';
import { AppError } from '@/shared/domain/errors/AppError';
import { Button } from '@/shared/presentation/components/Button';
import { Card } from '@/shared/presentation/components/Card';
import { Input } from '@/shared/presentation/components/Input';
import { useToastStore } from '@/shared/presentation/stores/toastStore';
import { emailSchema } from '@/shared/presentation/validation/formValidators';

const verifySchema = z.object({
  email: emailSchema,
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'El codigo debe tener exactamente 6 digitos numericos.'),
});

type VerifyFormValues = z.infer<typeof verifySchema>;

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const initialEmail = searchParams.get('email') ?? '';
  const [serverError, setServerError] = useState<string | null>(null);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [isResending, setIsResending] = useState(false);
  const navigate = useNavigate();
  const pushToast = useToastStore((s) => s.pushToast);

  const {
    register,
    handleSubmit,
    getValues,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<VerifyFormValues>({
    resolver: zodResolver(verifySchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: { email: initialEmail, code: '' },
  });

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSec((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSec]);

  async function onSubmit(values: VerifyFormValues) {
    setServerError(null);
    try {
      const msg = await container.auth.verifyEmail.execute(values);
      pushToast({
        variant: 'success',
        title: 'Correo verificado',
        description: msg,
      });
      navigate('/auth/login');
    } catch (err) {
      const appErr = err instanceof AppError ? err : null;
      setServerError(appErr?.message ?? 'No fue posible verificar el codigo.');
    }
  }

  async function handleResend() {
    const validEmail = await trigger('email');
    if (!validEmail) {
      return;
    }
    const email = getValues('email').trim();
    setServerError(null);
    setIsResending(true);
    try {
      const msg = await container.auth.resendCode.execute(email);
      setCooldownSec(60);
      pushToast({
        variant: 'info',
        title: 'Codigo reenviado',
        description: msg,
      });
    } catch (err) {
      const appErr = err instanceof AppError ? err : null;
      setServerError(appErr?.message ?? 'No fue posible reenviar el codigo.');
    } finally {
      setIsResending(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-6">
      <Card className="p-6 sm:p-8">
        <div className="mb-6 space-y-2">
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            Verificar correo
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Ingresa el codigo de 6 digitos enviado a tu correo. Tienes hasta 5 intentos por codigo.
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
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
            label="Codigo de verificacion"
            required
            inputMode="numeric"
            maxLength={6}
            autoComplete="one-time-code"
            placeholder="Ejemplo: 482910"
            hint="Codigo numerico de 6 digitos (expira en 5 minutos)."
            className="tabular-nums"
            error={errors.code?.message}
            {...register('code')}
          />

          <Button type="submit" className="w-full" isLoading={isSubmitting} loadingLabel="Verificando...">
            Confirmar codigo
          </Button>
        </form>

        <div className="mt-5 flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-4">
          <Button
            variant="secondary"
            onClick={handleResend}
            disabled={cooldownSec > 0}
            isLoading={isResending}
            loadingLabel="Reenviando..."
          >
            {cooldownSec > 0
              ? `Reenviar codigo en ${cooldownSec}s`
              : 'Reenviar codigo de verificacion'}
          </Button>
          <Link
            to="/auth/login"
            className="text-center text-sm font-semibold text-[var(--accent-text)] hover:underline"
          >
            Volver a iniciar sesion
          </Link>
        </div>
      </Card>
    </div>
  );
}
