import { useQuery } from '@tanstack/react-query';
import { CheckCircle, Clock } from '@phosphor-icons/react';
import { Link, useSearchParams } from 'react-router';
import { container } from '@/app/di/container';
import { LAST_PENDING_BOOKING_KEY } from '@/modules/bookings/presentation/pages/SeatSelectionPage';
import { BookingStatusBadges } from '@/modules/bookings/presentation/components/BookingStatusBadges';
import { Money } from '@/shared/domain/value-objects/Money';
import { Button } from '@/shared/presentation/components/Button';
import { Card } from '@/shared/presentation/components/Card';
import { LoadingState } from '@/shared/presentation/components/DataStateView';

export function PaymentSuccessPage() {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id');

  const pendingBookingId = (() => {
    try {
      return window.sessionStorage.getItem(LAST_PENDING_BOOKING_KEY);
    } catch {
      return null;
    }
  })();

  const bookingQuery = useQuery({
    queryKey: ['payment-confirm-booking', pendingBookingId],
    queryFn: () => container.bookings.getDetail.byId(pendingBookingId!),
    enabled: Boolean(pendingBookingId),
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data && (data.paymentStatus === 'PAID' || data.bookingStatus === 'CONFIRMED')) {
        return false;
      }
      return query.state.dataUpdateCount < 10 ? 3000 : false;
    },
  });

  const booking = bookingQuery.data;
  const isConfirmedPaid =
    booking?.paymentStatus === 'PAID' && booking?.bookingStatus === 'CONFIRMED';

  return (
    <div className="mx-auto max-w-xl py-6">
      <Card className="space-y-6 p-6 sm:p-8">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            {isConfirmedPaid ? (
              <CheckCircle
                size={28}
                weight="fill"
                className="text-[var(--status-success-fg)]"
                aria-hidden="true"
              />
            ) : (
              <Clock
                size={28}
                weight="fill"
                className="text-[var(--status-warning-fg)]"
                aria-hidden="true"
              />
            )}
            <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
              {isConfirmedPaid ? 'Pago confirmado' : 'Verificando confirmacion de pago'}
            </h1>
          </div>

          <p className="text-sm text-[var(--text-secondary)]">
            {isConfirmedPaid
              ? 'El servidor confirmo tu pago a traves del webhook de Stripe. Tu reserva esta lista.'
              : 'La redireccion desde Stripe no confirma el pago por si sola. Estamos consultando el estado real en el servidor.'}
          </p>
          {sessionId ? (
            <p className="text-xs text-[var(--text-secondary)] tabular-nums">
              Sesion Stripe: {sessionId}
            </p>
          ) : null}
        </div>

        {pendingBookingId && bookingQuery.isPending ? (
          <LoadingState label="Consultando estado de tu reserva..." />
        ) : null}

        {booking ? (
          <div className="space-y-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="tabular-nums font-display text-lg font-bold">{booking.code}</span>
              <span className="tabular-nums font-bold">{Money.pen(booking.total).format()}</span>
            </div>
            <BookingStatusBadges
              bookingStatus={booking.bookingStatus}
              paymentStatus={booking.paymentStatus}
            />
          </div>
        ) : null}

        <div className="flex flex-wrap gap-3">
          {pendingBookingId ? (
            <>
              <Button variant="secondary" onClick={() => void bookingQuery.refetch()}>
                Verificar estado ahora
              </Button>
              <Link
                to={`/bookings/${pendingBookingId}`}
                className="inline-flex min-h-11 items-center rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                Ir a mi ticket
              </Link>
            </>
          ) : (
            <Link
              to="/bookings"
              className="inline-flex min-h-11 items-center rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              Ver mis reservas
            </Link>
          )}
        </div>
      </Card>
    </div>
  );
}
