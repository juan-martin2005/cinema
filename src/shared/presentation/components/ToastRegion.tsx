import { CheckCircle, Info, Warning, X, XCircle } from '@phosphor-icons/react';
import { useToastStore, type ToastVariant } from '../stores/toastStore';

const stylesByVariant: Record<ToastVariant, string> = {
  info: 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]',
  success: 'border-[var(--status-success-fg)]/40 bg-[var(--status-success-bg)] text-[var(--status-success-fg)]',
  warning: 'border-[var(--status-warning-fg)]/40 bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)]',
  error: 'border-[var(--status-error-fg)]/40 bg-[var(--status-error-bg)] text-[var(--status-error-fg)]',
};

function ToastIcon({ variant }: { variant: ToastVariant }) {
  if (variant === 'success') return <CheckCircle size={20} weight="fill" aria-hidden="true" />;
  if (variant === 'warning') return <Warning size={20} weight="fill" aria-hidden="true" />;
  if (variant === 'error') return <XCircle size={20} weight="fill" aria-hidden="true" />;
  return <Info size={20} weight="fill" aria-hidden="true" />;
}

export function ToastRegion() {
  const toasts = useToastStore((s) => s.toasts);
  const dismissToast = useToastStore((s) => s.dismissToast);

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      aria-label="Notificaciones"
      className="fixed right-4 bottom-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role={toast.variant === 'error' ? 'alert' : 'status'}
          className={`flex items-start gap-3 rounded-xl border p-4 shadow-lg ${stylesByVariant[toast.variant]}`}
        >
          <span className="mt-0.5 shrink-0">
            <ToastIcon variant={toast.variant} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{toast.title}</p>
            {toast.description ? (
              <p className="mt-0.5 text-xs opacity-90">{toast.description}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Cerrar notificacion"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md hover:bg-black/10 dark:hover:bg-white/10"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
