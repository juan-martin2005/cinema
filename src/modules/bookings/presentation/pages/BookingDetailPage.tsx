import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CreditCard } from '@phosphor-icons/react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { container } from '@/app/di/container';
import { AppError } from '@/shared/domain/errors/AppError';
import { formatLimaDateTime } from '@/shared/domain/value-objects/LimaDateTime';
import { Money } from '@/shared/domain/value-objects/Money';
import { Button } from '@/shared/presentation/components/Button';
import { Card } from '@/shared/presentation/components/Card';
import { ErrorState, LoadingState } from '@/shared/presentation/components/DataStateView';
import { ModalDialog } from '@/shared/presentation/components/ModalDialog';
import { useToastStore } from '@/shared/presentation/stores/toastStore';
import { isBookingCancellable, isBookingPayable } from '../../domain/rules/bookingRules';
import { BookingStatusBadges } from '../components/BookingStatusBadges';
import { CountdownTimer } from '../components/CountdownTimer';
import { LAST_PENDING_BOOKING_KEY } from './SeatSelectionPage';

export function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.pushToast);

  const [isPaying, setIsPaying] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const bookingQuery = useQuery({
    queryKey: ['booking', id],
    queryFn: () => container.bookings.getDetail.byId(id!),
    enabled: Boolean(id),
  });

  const showTimeId = bookingQuery.data?.showTimeId;
  const showTimeQuery = useQuery({
    queryKey: ['showtime', showTimeId],
    queryFn: () => container.showtimes.get.getById(showTimeId!),
    enabled: Boolean(showTimeId),
  });

  async function handleCheckout() {
    if (!id) return;
    setIsPaying(true);
    setCheckoutError(null);
    try {
      window.sessionStorage.setItem(LAST_PENDING_BOOKING_KEY, id);
      const session = await container.payments.startCheckout.execute(id);
      window.location.assign(session.url);
    } catch (err) {
      const appErr = err instanceof AppError ? err : null;
      setCheckoutError(
        appErr?.message ?? 'No pudimos iniciar la sesion de pago en Stripe.',
      );
      setIsPaying(false);
    }
  }

  async function handleCancel() {
    if (!id) return;
    setIsCancelling(true);
    try {
      const updated = await container.bookings.cancel.execute(id);
      queryClient.setQueryData(['booking', id], updated);
      await queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
      setCancelOpen(false);
      pushToast({
        variant: 'info',
        title: 'Reserva cancelada',
        description: `Estado del pago: ${updated.paymentStatus}.`,
      });
    } catch (err) {
      pushToast({
        variant: 'error',
        title: 'Error al cancelar',
        description: err instanceof AppError ? err.message : 'No fue posible cancelar la reserva.',
      });
    } finally {
      setIsCancelling(false);
    }
  }

  if (bookingQuery.isPending) {
    return <LoadingState label="Cargando detalle de reserva..." />;
  }

  if (bookingQuery.isError) {
    return (
      <ErrorState
        message={
          bookingQuery.error instanceof AppError
            ? bookingQuery.error.message
            : 'No pudimos cargar la reserva.'
        }
        onRetry={() => void bookingQuery.refetch()}
      />
    );
  }

  const booking = bookingQuery.data;
  const payable = isBookingPayable(booking);
  const cancellable = isBookingCancellable(booking);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          to="/bookings"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--accent-text)] hover:underline"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Volver a mis reservas</span>
        </Link>
      </div>

      <Card className="space-y-6 p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-start">
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
              Ticket de reserva
            </p>
            <h1 className="tabular-nums font-display text-3xl font-bold text-[var(--text-primary)]">
              {booking.code}
            </h1>
            <BookingStatusBadges
              bookingStatus={booking.bookingStatus}
              paymentStatus={booking.paymentStatus}
            />
          </div>

          <div className="space-y-1 text-sm text-[var(--text-secondary)] sm:text-right">
            <p>
              Emitida:{' '}
              <span className="tabular-nums font-medium text-[var(--text-primary)]">
                {formatLimaDateTime(booking.createdAt)}
              </span>
            </p>
            {showTimeQuery.data ? (
              <p>
                Funcion:{' '}
                <span className="tabular-nums font-medium text-[var(--text-primary)]">
                  {formatLimaDateTime(showTimeQuery.data.startTime)} ({showTimeQuery.data.room.name})
                </span>
              </p>
            ) : null}
          </div>
        </div>

        {booking.bookingStatus === 'PENDING' ? (
          <CountdownTimer expiredAt={booking.expiredAt} />
        ) : null}

        {booking.paymentStatus === 'CANCEL_PENDING' ||
        booking.paymentStatus === 'REFUND_PENDING' ? (
          <div
            role="status"
            className="rounded-lg border border-[var(--status-warning-fg)]/40 bg-[var(--status-warning-bg)] p-4 text-sm text-[var(--status-warning-fg)]"
          >
            La cancelacion o devolucion esta en proceso con la pasarela de pago. Las butacas se
            liberaran en cuanto finalice la conciliacion.
          </div>
        ) : null}

        <div className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Detalle de butacas
          </h2>
          <div className="overflow-x-auto rounded-lg border border-[var(--border-subtle)]">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Butaca</th>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="px-4 py-3 text-right">Importe</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {booking.details.map((detail) => (
                  <tr key={detail.id}>
                    <td className="tabular-nums px-4 py-3 font-semibold">{detail.seatLabel}</td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">{detail.ticketType}</td>
                    <td className="tabular-nums px-4 py-3 text-right font-medium">
                      {Money.pen(detail.price).format()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-sm">
          <div className="flex justify-between">
            <span className="text-[var(--text-secondary)]">Subtotal</span>
            <span className="tabular-nums font-medium">{Money.pen(booking.subTotal).format()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-secondary)]">Impuesto</span>
            <span className="tabular-nums font-medium">{Money.pen(booking.tax).format()}</span>
          </div>
          <div className="flex justify-between border-t border-[var(--border-subtle)] pt-2 text-lg font-bold text-[var(--text-primary)]">
            <span>Total ({booking.currency})</span>
            <span className="tabular-nums text-[var(--accent-text)]">
              {Money.pen(booking.total).format()}
            </span>
          </div>
        </div>

        {checkoutError ? (
          <div
            role="alert"
            className="rounded-lg border border-[var(--status-error-fg)]/40 bg-[var(--status-error-bg)] p-4 text-sm font-medium text-[var(--status-error-fg)]"
          >
            {checkoutError}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          {payable ? (
            <Button
              size="lg"
              isLoading={isPaying}
              loadingLabel="Abriendo Stripe..."
              onClick={handleCheckout}
            >
              <CreditCard size={18} aria-hidden="true" />
              <span>Continuar al pago en Stripe</span>
            </Button>
          ) : null}

          {cancellable ? (
            <Button variant="danger" size="lg" onClick={() => setCancelOpen(true)}>
              Cancelar reserva
            </Button>
          ) : null}
        </div>
      </Card>

      <ModalDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Confirmar cancelacion"
        description={`Se cancelara la reserva ${booking.code}. Esta accion no se puede deshacer.`}
      >
        <div className="mt-4 flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={() => setCancelOpen(false)}>
            Volver
          </Button>
          <Button
            variant="danger"
            isLoading={isCancelling}
            loadingLabel="Cancelando..."
            onClick={handleCancel}
          >
            Si, cancelar reserva
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
}
