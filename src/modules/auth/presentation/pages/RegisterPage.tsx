import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';
import { container } from '@/app/di/container';
import { AppError } from '@/shared/domain/errors/AppError';
import { Button } from '@/shared/presentation/components/Button';
import { Card } from '@/shared/presentation/components/Card';
import { Input } from '@/shared/presentation/components/Input';
import { useToastStore } from '@/shared/presentation/stores/toastStore';

const registerSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio.'),
  lastName: z.string().trim().min(1, 'El apellido es obligatorio.'),
  email: z.string().trim().email('Ingresa un correo electronico valido.'),
  password: z
    .string()
    .min(8, 'La contrasena debe tener al menos 8 caracteres.')
    .max(72, 'La contrasena no puede superar los 72 caracteres.'),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const [serverError, setServerError] = useState<string | null>(null);
  const navigate = useNavigate();
  const pushToast = useToastStore((s) => s.pushToast);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  async function onSubmit(values: RegisterFormValues) {
    setServerError(null);
    try {
      const msg = await container.auth.register.execute(values);
      pushToast({
        variant: 'success',
        title: 'Cuenta registrada',
        description: msg,
      });
      navigate(`/auth/verify-email?email=${encodeURIComponent(values.email.trim())}`);
    } catch (err) {
      if (err instanceof AppError) {
        if (err.fieldErrors) {
          for (const [field, message] of Object.entries(err.fieldErrors)) {
            if (field === 'name' || field === 'lastName' || field === 'email' || field === 'password') {
              setError(field, { message });
            }
          }
        }
        setServerError(err.message);
      } else {
        setServerError('No fue posible completar el registro.');
      }
    }
  }

  return (
    <div className="mx-auto max-w-md py-6">
      <Card className="p-6 sm:p-8">
        <div className="mb-6 space-y-2">
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            Crear cuenta
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Te enviaremos un codigo de verificacion por correo para activar tu acceso.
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Nombre"
              autoComplete="given-name"
              required
              error={errors.name?.message}
              {...register('name')}
            />
            <Input
              label="Apellido"
              autoComplete="family-name"
              required
              error={errors.lastName?.message}
              {...register('lastName')}
            />
          </div>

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
            autoComplete="new-password"
            required
            hint="Entre 8 y 72 caracteres."
            error={errors.password?.message}
            {...register('password')}
          />

          <Button type="submit" className="w-full" isLoading={isSubmitting} loadingLabel="Registrando...">
            Crear cuenta y enviar codigo
          </Button>
        </form>

        <p className="mt-6 border-t border-[var(--border-subtle)] pt-4 text-sm text-[var(--text-secondary)]">
          ¿Ya tienes una cuenta verificada?{' '}
          <Link to="/auth/login" className="font-semibold text-[var(--accent-text)] hover:underline">
            Inicia sesion
          </Link>
        </p>
      </Card>
    </div>
  );
}
