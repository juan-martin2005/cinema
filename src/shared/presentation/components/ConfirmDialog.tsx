import { ShieldWarning, Trash, WarningCircle } from '@phosphor-icons/react';
import { Button } from './Button';
import { ModalDialog } from './ModalDialog';

export type ConfirmDialogTone = 'danger' | 'warning' | 'security';

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tone?: ConfirmDialogTone;
  confirmVariant?: 'primary' | 'danger';
  title: string;
  description: string;
  details?: string[];
  confirmLabel?: string;
  cancelLabel?: string;
  isLoading?: boolean;
  loadingLabel?: string;
  onConfirm: () => void | Promise<void>;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  tone = 'warning',
  confirmVariant,
  title,
  description,
  details,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  isLoading = false,
  loadingLabel = 'Procesando...',
  onConfirm,
}: ConfirmDialogProps) {
  const isDanger = tone === 'danger';
  const resolvedButtonVariant = confirmVariant ?? (isDanger ? 'danger' : 'primary');

  const bannerClasses = isDanger
    ? 'border-[var(--status-error-fg)]/40 bg-[var(--status-error-bg)] text-[var(--status-error-fg)]'
    : 'border-[var(--status-warning-fg)]/40 bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)]';

  const Icon = tone === 'security' ? ShieldWarning : isDanger ? Trash : WarningCircle;
  const noticeTitle =
    tone === 'security'
      ? 'Confirmacion de seguridad'
      : isDanger
        ? 'Accion irreversible'
        : 'Advertencia antes de continuar';

  return (
    <ModalDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isLoading) {
          onOpenChange(nextOpen);
        }
      }}
      title={title}
      description={description}
    >
      <div className="space-y-4">
        <div className={`flex items-start gap-3 rounded-lg border p-3.5 text-sm ${bannerClasses}`}>
          <Icon size={20} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
          <div className="space-y-1.5">
            <p className="font-semibold">{noticeTitle}</p>
            {details && details.length > 0 ? (
              <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed">
                {details.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-3 pt-1">
          <Button
            variant="secondary"
            disabled={isLoading}
            onClick={() => onOpenChange(false)}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={resolvedButtonVariant}
            isLoading={isLoading}
            loadingLabel={loadingLabel}
            onClick={() => void onConfirm()}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </ModalDialog>
  );
}
