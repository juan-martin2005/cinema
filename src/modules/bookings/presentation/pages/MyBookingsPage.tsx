import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { container } from '@/app/di/container';
import { AppError } from '@/shared/domain/errors/AppError';
import { formatLimaDateTime } from '@/shared/domain/value-objects/LimaDateTime';
import { Money } from '@/shared/domain/value-objects/Money';
import { Button } from '@/shared/presentation/components/Button';
import { Card } from '@/shared/presentation/components/Card';
import { ConfirmDialog } from '@/shared/presentation/components/ConfirmDialog';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/shared/presentation/components/DataStateView';
import { Input } from '@/shared/presentation/components/Input';
import { useToastStore } from '@/shared/presentation/stores/toastStore';
import type { Booking } from '../../domain/entities/Booking';
import { isBookingCancellable, isBookingPayable } from '../../domain/rules/bookingRules';
import { BookingStatusBadges } from '../components/BookingStatusBadges';
import { CountdownTimer } from '../components/CountdownTimer';

type BookingStatusFilter = 'all' | 'pending' | 'confirmed' | 'closed';

export function MyBookingsPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.pushToast);

  const [codeSearch, setCodeSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<BookingStatusFilter>('all');
  const [searchedBooking, setSearchedBooking] = useState<Booking | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const bookingsQuery = useQuery({
    queryKey: ['my-bookings'],
    queryFn: () => container.bookings.getMine.execute(),
  });

  const filterCounts = useMemo(() => {
    const items = bookingsQuery.data ?? [];
    return {
      all: items.length,
      pending: items.filter((b) => b.bookingStatus === 'PENDING').length,
      confirmed: items.filter(
        (b) => b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'USED',
      ).length,
      closed: items.filter(
        (b) => b.bookingStatus === 'CANCELLED' || b.bookingStatus === 'EXPIRED',
      ).length,
    };
  }, [bookingsQuery.data]);

  const listToRender = useMemo(() => {
    if (searchedBooking) {
      return [searchedBooking];
    }
    const items = bookingsQuery.data ?? [];
    if (statusFilter === 'pending') {
      return items.filter((b) => b.bookingStatus === 'PENDING');
    }
    if (statusFilter === 'confirmed') {
      return items.filter((b) => b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'USED');
    }
    if (statusFilter === 'closed') {
      return items.filter((b) => b.bookingStatus === 'CANCELLED' || b.bookingStatus === 'EXPIRED');
    }
    return items;
  }, [bookingsQuery.data, searchedBooking, statusFilter]);

  async function handleCopyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      pushToast({
        variant: 'info',
        title: 'Codigo copiado',
        description: `Se copio ${code} al portapapeles.`,
      });
    } catch {
      pushToast({
        variant: 'warning',
        title: 'No se pudo copiar',
        description: `Copia manualmente el codigo: ${code}`,
      });
    }
  }

  async function handleSearchByCode(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = codeSearch.trim();
    if (!trimmed) {
      setSearchedBooking(null);
      setSearchError(null);
      return;
    }
    if (trimmed.length < 3) {
      setSearchError('Ingresa al menos 3 caracteres del codigo de reserva.');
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

      <Card className="space-y-4 p-4">
        <form
          onSubmit={handleSearchByCode}
          noValidate
          className="flex flex-col gap-3 sm:flex-row sm:items-start"
        >
          <div className="flex-1">
            <Input
              label="Buscar reserva por codigo"
              placeholder="Ejemplo: BKG-77EFF24A"
              value={codeSearch}
              error={searchError ?? undefined}
              onChange={(e) => {
                setCodeSearch(e.target.value);
                setSearchError(null);
                if (!e.target.value.trim()) {
                  setSearchedBooking(null);
                }
              }}
            />
          </div>
          <div className="flex gap-2 sm:pt-7">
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
          </div>
        </form>

        {!searchedBooking && bookingsQuery.isSuccess && bookingsQuery.data.length > 0 ? (
          <div
            className="flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-3"
            role="group"
            aria-label="Filtrar reservas por estado"
          >
            {(
              [
                { key: 'all', label: `Todas (${filterCounts.all})` },
                { key: 'pending', label: `Pendientes (${filterCounts.pending})` },
                { key: 'confirmed', label: `Confirmadas (${filterCounts.confirmed})` },
                { key: 'closed', label: `Canceladas / Expiradas (${filterCounts.closed})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                aria-pressed={statusFilter === tab.key}
                onClick={() => setStatusFilter(tab.key)}
                className={`min-h-10 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  statusFilter === tab.key
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                    : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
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
          title={
            statusFilter === 'all'
              ? 'Aun no tienes reservas registradas'
              : 'No hay reservas en este estado'
          }
          description={
            statusFilter === 'all'
              ? 'Explora la cartelera, elige una funcion y selecciona tus butacas.'
              : 'Prueba cambiando el filtro para revisar tus otras reservas.'
          }
          action={
            statusFilter === 'all' ? (
              <Link
                to="/"
                className="inline-flex min-h-11 items-center rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                Ir a cartelera
              </Link>
            ) : (
              <Button variant="secondary" onClick={() => setStatusFilter('all')}>
                Ver todas las reservas
              </Button>
            )
          }
        />
      ) : null}

      {listToRender.length > 0 ? (
        <div className="space-y-4">
          {listToRender.map((booking) => (
            <Card key={booking.id} className="space-y-4 p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="tabular-nums text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
                      Codigo {booking.code}
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleCopyCode(booking.code)}
                      aria-label={`Copiar codigo ${booking.code}`}
                      className="inline-flex min-h-8 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                    >
                      <Copy size={14} aria-hidden="true" />
                      <span>Copiar</span>
                    </button>
                  </div>
                  <BookingStatusBadges
                    bookingStatus={booking.bookingStatus}
                    paymentStatus={booking.paymentStatus}
                  />
                  <p className="text-sm text-[var(--text-secondary)]">
                    Creada:{' '}
                    <span className="tabular-nums">{formatLimaDateTime(booking.createdAt)}</span>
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

      <ConfirmDialog
        open={Boolean(bookingToCancel)}
        onOpenChange={(open) => {
          if (!open) setBookingToCancel(null);
        }}
        tone="danger"
        title="Confirmar cancelacion de reserva"
        description={
          bookingToCancel
            ? `Vas a cancelar definitivamente la reserva ${bookingToCancel.code}.`
            : 'Vas a cancelar esta reserva.'
        }
        details={[
          'Las butacas reservadas quedaran liberadas de inmediato para otros usuarios.',
          'Si la reserva ya fue pagada, se iniciara automaticamente el reembolso en Stripe.',
          'Esta accion no se puede deshacer.',
        ]}
        confirmLabel="Si, cancelar reserva"
        cancelLabel="Mantener reserva"
        isLoading={isCancelling}
        loadingLabel="Cancelando..."
        onConfirm={handleConfirmCancel}
      />
    </div>
  );
}
