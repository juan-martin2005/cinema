import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { container } from '@/app/di/container';
import { AppError } from '@/shared/domain/errors/AppError';
import { formatLimaDateTime } from '@/shared/domain/value-objects/LimaDateTime';
import { Money } from '@/shared/domain/value-objects/Money';
import { Button } from '@/shared/presentation/components/Button';
import { Card } from '@/shared/presentation/components/Card';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/shared/presentation/components/DataStateView';
import { Input } from '@/shared/presentation/components/Input';
import { ModalDialog } from '@/shared/presentation/components/ModalDialog';
import { useToastStore } from '@/shared/presentation/stores/toastStore';
import type { Booking } from '../../domain/entities/Booking';
import { isBookingCancellable, isBookingPayable } from '../../domain/rules/bookingRules';
import { BookingStatusBadges } from '../components/BookingStatusBadges';
import { CountdownTimer } from '../components/CountdownTimer';

export function MyBookingsPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.pushToast);

  const [codeSearch, setCodeSearch] = useState('');
  const [searchedBooking, setSearchedBooking] = useState<Booking | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const bookingsQuery = useQuery({
    queryKey: ['my-bookings'],
    queryFn: () => container.bookings.getMine.execute(),
  });

  async function handleSearchByCode(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = codeSearch.trim();
    if (!trimmed) {
      setSearchedBooking(null);
      setSearchError(null);
      return;
    }
    setIsSearching(true);
    setSearchError(null);
    try {
      const found = await container.bookings.getDetail.byCode(trimmed);
      setSearchedBooking(found);
    } catch (err) {
      setSearchedBooking(null);
      setSearchError(err instanceof AppError ? err.message : 'No encontramos esa reserva.');
    } finally {
      setIsSearching(false);
    }
  }

  async function handleConfirmCancel() {
    if (!bookingToCancel) return;
    setIsCancelling(true);
    try {
      const updated = await container.bookings.cancel.execute(bookingToCancel.id);
      if (searchedBooking?.id === updated.id) {
        setSearchedBooking(updated);
      }
      await queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
      pushToast({
        variant: 'info',
        title: 'Reserva actualizada',
        description: `Estado actual del pago: ${updated.paymentStatus}.`,
      });
      setBookingToCancel(null);
    } catch (err) {
      pushToast({
        variant: 'error',
        title: 'No se pudo cancelar',
        description: err instanceof AppError ? err.message : 'Error al cancelar la reserva.',
      });
    } finally {
      setIsCancelling(false);
    }
  }

  const listToRender = searchedBooking ? [searchedBooking] : (bookingsQuery.data ?? []);

  return (
    <div className="space-y-8">
      <div className="space-y-2 border-b border-[var(--border-subtle)] pb-6">
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)] sm:text-4xl">
          Mis reservas
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Revisa tus codigos de entrada, completa pagos pendientes o gestiona cancelaciones antes
          del inicio de tu funcion.
        </p>
      </div>

      <Card className="p-4">
        <form onSubmit={handleSearchByCode} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label="Buscar reserva por codigo"
              placeholder="Ejemplo: RES-123456"
              value={codeSearch}
              onChange={(e) => {
                setCodeSearch(e.target.value);
                if (!e.target.value.trim()) {
                  setSearchedBooking(null);
                  setSearchError(null);
                }
              }}
            />
          </div>
          <Button type="submit" variant="secondary" isLoading={isSearching} loadingLabel="Buscando...">
            Buscar codigo
          </Button>
          {searchedBooking ? (
            <Button
              variant="ghost"
              onClick={() => {
                setCodeSearch('');
                setSearchedBooking(null);
                setSearchError(null);
              }}
            >
              Ver todas
            </Button>
          ) : null}
        </form>
        {searchError ? (
          <p role="alert" className="mt-3 text-sm font-medium text-[var(--status-error-fg)]">
            {searchError}
          </p>
        ) : null}
      </Card>

      {bookingsQuery.isPending && !searchedBooking ? (
        <LoadingState label="Cargando tus reservas..." />
      ) : null}

      {bookingsQuery.isError && !searchedBooking ? (
        <ErrorState
          message={
            bookingsQuery.error instanceof AppError
              ? bookingsQuery.error.message
              : 'No pudimos cargar tus reservas.'
          }
          onRetry={() => void bookingsQuery.refetch()}
        />
      ) : null}

      {!bookingsQuery.isPending && listToRender.length === 0 ? (
        <EmptyState
          title="Aun no tienes reservas registradas"
          description="Explora la cartelera, elige una funcion y selecciona tus butacas."
          action={
            <Link
              to="/"
              className="inline-flex min-h-11 items-center rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              Ir a cartelera
            </Link>
          }
        />
      ) : null}

      {listToRender.length > 0 ? (
        <div className="space-y-4">
          {listToRender.map((booking) => (
            <Card key={booking.id} className="space-y-4 p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="space-y-2">
                  <p className="tabular-nums text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
                    Codigo {booking.code}
                  </p>
                  <BookingStatusBadges
                    bookingStatus={booking.bookingStatus}
                    paymentStatus={booking.paymentStatus}
                  />
                  <p className="text-sm text-[var(--text-secondary)]">
                    Creada: <span className="tabular-nums">{formatLimaDateTime(booking.createdAt)}</span>
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-xs text-[var(--text-secondary)]">Total ({booking.currency})</p>
                  <p className="tabular-nums font-display text-2xl font-bold text-[var(--text-primary)]">
                    {Money.pen(booking.total).format()}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-medium text-[var(--text-secondary)]">Butacas:</span>
                {booking.details.map((detail) => (
                  <span
                    key={detail.id}
                    className="tabular-nums rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-semibold"
                  >
                    {detail.seatLabel}
                  </span>
                ))}
              </div>

              {booking.bookingStatus === 'PENDING' ? (
                <CountdownTimer expiredAt={booking.expiredAt} />
              ) : null}

              <div className="flex flex-wrap items-center gap-3 border-t border-[var(--border-subtle)] pt-4">
                <Link
                  to={`/bookings/${booking.id}`}
                  className="inline-flex min-h-11 items-center rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
                >
                  {isBookingPayable(booking) ? 'Ver ticket y pagar' : 'Ver detalle'}
                </Link>

                {isBookingCancellable(booking) ? (
                  <Button variant="danger" size="md" onClick={() => setBookingToCancel(booking)}>
                    Cancelar reserva
                  </Button>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      ) : null}

      <ModalDialog
        open={Boolean(bookingToCancel)}
        onOpenChange={(open) => {
          if (!open) setBookingToCancel(null);
        }}
        title="Confirmar cancelacion de reserva"
        description={
          bookingToCancel
            ? `Vas a cancelar la reserva ${bookingToCancel.code}. Si ya fue pagada, se iniciara el proceso de reembolso.`
            : undefined
        }
      >
        <div className="mt-4 flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={() => setBookingToCancel(null)}>
            Mantener reserva
          </Button>
          <Button
            variant="danger"
            isLoading={isCancelling}
            loadingLabel="Cancelando..."
            onClick={handleConfirmCancel}
          >
            Confirmar cancelacion
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
}
