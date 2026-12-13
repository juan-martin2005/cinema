import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { container } from '@/app/di/container';
import { AppError } from '@/shared/domain/errors/AppError';
import type { TokenPair } from '@/shared/domain/ports/TokenStoragePort';
import { Button } from '@/shared/presentation/components/Button';
import { Card } from '@/shared/presentation/components/Card';
import { ErrorState, LoadingState } from '@/shared/presentation/components/DataStateView';
import { useToastStore } from '@/shared/presentation/stores/toastStore';
import { useAuthStore } from '../stores/authStore';
import { runOAuthSingleFlight } from '../utils/oauthSingleFlight';

export function OAuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const code = searchParams.get('code')?.trim() ?? '';
  const oauthError = searchParams.get('error');
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const initialAuthenticatedRef = useRef(isAuthenticated);
  const setSessionTokens = useAuthStore((s) => s.setSessionTokens);
  const pushToast = useToastStore((s) => s.pushToast);

  const [errorMessage, setErrorMessage] = useState<string | null>(() => {
    if (oauthError) {
      return 'El proveedor externo rechazo o cancelo la autorizacion.';
    }
    return code ? null : 'No se recibio ningun codigo de autorizacion OAuth2 en la URL.';
  });
  const [needsManualLink, setNeedsManualLink] = useState(false);

  useEffect(() => {
    if (!code || oauthError) {
      return;
    }

    let cancelled = false;
    const wasAuthenticated = initialAuthenticatedRef.current;
    const cacheKey = `${wasAuthenticated ? 'link' : 'exchange'}:${code}`;

    const exchangePromise = runOAuthSingleFlight(cacheKey, () =>
      wasAuthenticated
        ? container.auth.linkOAuth.execute(code)
        : container.auth.exchangeOAuth.execute(code),
    );

    async function resolveExchange(promise: Promise<TokenPair>) {
      try {
        const tokens = await promise;
        if (cancelled) return;
        setSessionTokens(tokens);
        pushToast({
          variant: 'success',
          title: wasAuthenticated ? 'Cuenta vinculada' : 'Sesion iniciada',
          description: wasAuthenticated
            ? 'Tu proveedor externo quedo vinculado a tu cuenta.'
            : 'Autenticacion externa completada.',
        });
        navigate('/', { replace: true });
      } catch (err) {
        if (cancelled) return;
        const appErr = err instanceof AppError ? err : null;
        if (appErr?.status === 409) {
          setNeedsManualLink(true);
        }
        setErrorMessage(
          appErr?.message ?? 'No se pudo completar el intercambio del codigo de acceso.',
        );
      }
    }

    void resolveExchange(exchangePromise);
    return () => {
      cancelled = true;
    };
  }, [code, oauthError, navigate, pushToast, setSessionTokens]);

  if (!errorMessage) {
    return (
      <div className="mx-auto max-w-md space-y-4 py-8">
        <h1 className="sr-only">Completando autenticacion externa</h1>
        <LoadingState label="Validando acceso externo..." />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg py-8">
      <Card className="space-y-4 p-6">
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
          Acceso externo OAuth2
        </h1>
        <ErrorState title="No pudimos completar la autenticacion" message={errorMessage} />
        {needsManualLink ? (
          <p className="text-sm text-[var(--text-secondary)]">
            Tu correo ya pertenece a una cuenta local. Inicia sesion primero con tu correo y
            contrasena y luego vincula Google o Facebook desde Seguridad de cuenta.
          </p>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <Link
            to="/auth/login"
            className="inline-flex min-h-11 items-center rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            Ir a iniciar sesion
          </Link>
          <Button variant="secondary" onClick={() => navigate('/')}>
            Volver a cartelera
          </Button>
        </div>
      </Card>
    </div>
  );
}
