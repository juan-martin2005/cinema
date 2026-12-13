import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';
import { container } from '@/app/di/container';
import { AppError } from '@/shared/domain/errors/AppError';
import { Button } from '@/shared/presentation/components/Button';
import { Card } from '@/shared/presentation/components/Card';
import { Input } from '@/shared/presentation/components/Input';
import { PasswordInput } from '@/shared/presentation/components/PasswordInput';
import { useToastStore } from '@/shared/presentation/stores/toastStore';
import {
  emailSchema,
  personNameSchema,
  strongPasswordSchema,
} from '@/shared/presentation/validation/formValidators';
import { OAuthProviderButtons } from '../components/OAuthProviderButtons';

const registerSchema = z
  .object({
    name: personNameSchema('El nombre'),
    lastName: personNameSchema('El apellido'),
    email: emailSchema,
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, 'Confirma tu contrasena.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Las contrasenas no coinciden.',
    path: ['confirmPassword'],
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
    control,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: {
      name: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const passwordValue = useWatch({ control, name: 'password', defaultValue: '' });

  async function onSubmit(values: RegisterFormValues) {
    setServerError(null);
    try {
      const msg = await container.auth.register.execute({
        name: values.name,
        lastName: values.lastName,
        email: values.email,
        password: values.password,
      });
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

          <PasswordInput
            label="Contrasena"
            autoComplete="new-password"
            required
            showRequirements
            currentValue={passwordValue}
            error={errors.password?.message}
            {...register('password')}
          />

          <PasswordInput
            label="Confirmar contrasena"
            autoComplete="new-password"
            required
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />

          <Button type="submit" className="w-full" isLoading={isSubmitting} loadingLabel="Registrando...">
            Crear cuenta y enviar codigo
          </Button>
        </form>

        <div className="my-6 flex items-center gap-3">
          <span className="h-px flex-1 bg-[var(--border-subtle)]" aria-hidden="true" />
          <span className="text-xs font-medium text-[var(--text-secondary)]">O registrate con</span>
          <span className="h-px flex-1 bg-[var(--border-subtle)]" aria-hidden="true" />
        </div>

        <OAuthProviderButtons mode="register" />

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
