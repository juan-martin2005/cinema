import { FilmSlate, WarningCircle } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { Button } from './Button';

export function LoadingState({ label = 'Cargando informacion...' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center"
    >
      <span
        aria-hidden="true"
        className="h-8 w-8 animate-spin rounded-full border-3 border-[var(--accent-primary)] border-t-transparent"
      />
      <p className="text-sm font-medium text-[var(--text-secondary)]">{label}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
      <FilmSlate size={32} className="text-[var(--text-secondary)]" aria-hidden="true" />
      <div className="max-w-md space-y-1">
        <p className="font-display text-lg font-semibold text-[var(--text-primary)]">{title}</p>
        <p className="text-sm text-[var(--text-secondary)]">{description}</p>
      </div>
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = 'No pudimos cargar los datos',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-[var(--status-error-fg)]/30 bg-[var(--status-error-bg)] p-8 text-center text-[var(--status-error-fg)]"
    >
      <WarningCircle size={32} weight="fill" aria-hidden="true" />
      <div className="max-w-md space-y-1">
        <p className="font-display text-lg font-semibold">{title}</p>
        <p className="text-sm">{message}</p>
      </div>
      {onRetry ? (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Reintentar
        </Button>
      ) : null}
    </div>
  );
}
