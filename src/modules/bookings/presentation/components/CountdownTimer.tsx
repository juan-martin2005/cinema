import { Clock } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { formatCountdown, secondsUntil } from '@/shared/domain/value-objects/LimaDateTime';

export function CountdownTimer({ expiredAt }: { expiredAt: string | null }) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!expiredAt) return;
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [expiredAt]);

  if (!expiredAt) {
    return null;
  }

  const remaining = secondsUntil(expiredAt, new Date(nowMs));
  const isExpired = remaining <= 0;

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold tabular-nums ${
        isExpired
          ? 'border-[var(--status-error-fg)]/40 bg-[var(--status-error-bg)] text-[var(--status-error-fg)]'
          : 'border-[var(--status-warning-fg)]/40 bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)]'
      }`}
    >
      <Clock size={16} weight="bold" aria-hidden="true" />
      <span>
        {isExpired
          ? 'Tiempo de reserva vencido'
          : `Tiempo restante para pagar: ${formatCountdown(remaining)}`}
      </span>
    </div>
  );
}
