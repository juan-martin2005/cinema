import { XCircle } from '@phosphor-icons/react';
import { Link } from 'react-router';
import { LAST_PENDING_BOOKING_KEY } from '@/modules/bookings/presentation/pages/SeatSelectionPage';
import { Card } from '@/shared/presentation/components/Card';

export function PaymentCancelPage() {
  const pendingBookingId = (() => {
    try {
      return window.sessionStorage.getItem(LAST_PENDING_BOOKING_KEY);
    } catch {
      return null;
    }
  })();

  return (
    <div className="mx-auto max-w-xl py-6">
      <Card className="space-y-5 p-6 sm:p-8">
        <div className="flex items-center gap-2">
          <XCircle size={28} weight="fill" className="text-[var(--status-error-fg)]" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            Pago cancelado
          </h1>
        </div>

        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          Saliste de Stripe Checkout sin completar el cobro. Si tu reserva aun no ha expirado,
          puedes reintentar el pago desde el detalle de tu ticket.
        </p>

        <div className="flex flex-wrap gap-3">
          {pendingBookingId ? (
            <Link
              to={`/bookings/${pendingBookingId}`}
              className="inline-flex min-h-11 items-center rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              Volver a mi reserva
            </Link>
          ) : null}
          <Link
            to="/bookings"
            className="inline-flex min-h-11 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            Ir a mis reservas
          </Link>
        </div>
      </Card>
    </div>
  );
}
