import { useQuery } from '@tanstack/react-query';
import { ArrowsClockwise, ArrowLeft } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { container } from '@/app/di/container';
import { useAuthStore } from '@/modules/auth/presentation/stores/authStore';
import { SeatMapGrid } from '@/modules/rooms/presentation/components/SeatMapGrid';
import { canBookShowTime } from '@/modules/showtimes/domain/rules/showTimeRules';
import { AppError } from '@/shared/domain/errors/AppError';
import { formatLimaShortDate, formatLimaTime } from '@/shared/domain/value-objects/LimaDateTime';
import { Money } from '@/shared/domain/value-objects/Money';
import { env } from '@/shared/infrastructure/config/env';
import { Badge } from '@/shared/presentation/components/Badge';
import { Button } from '@/shared/presentation/components/Button';
import { Card } from '@/shared/presentation/components/Card';
import { ConfirmDialog } from '@/shared/presentation/components/ConfirmDialog';
import { ErrorState, LoadingState } from '@/shared/presentation/components/DataStateView';
import { useToastStore } from '@/shared/presentation/stores/toastStore';
import {
  estimateBookingAmounts,
  MAX_SEATS_PER_BOOKING,
} from '../../domain/rules/bookingRules';

interface SeatSelectionLocationState {
  movieTitle?: string;
  movieId?: string;
}

export const LAST_PENDING_BOOKING_KEY = 'cinema_last_pending_booking_id';

export function SeatSelectionPage() {
  const { showTimeId } = useParams<{ showTimeId: string }>();
  const location = useLocation();
  const state = (location.state as SeatSelectionLocationState | null) ?? null;
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const pushToast = useToastStore((s) => s.pushToast);

  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const showTimeQuery = useQuery({
    queryKey: ['showtime', showTimeId],
    queryFn: () => container.showtimes.get.getById(showTimeId!),
    enabled: Boolean(showTimeId),
  });

  const roomId = showTimeQuery.data?.room.id;
  const cinemaId = showTimeQuery.data?.room.cinemaId;

  const seatsQuery = useQuery({
    queryKey: ['seats', roomId],
    queryFn: () => container.rooms.getSeats.execute(roomId!),
    enabled: Boolean(roomId),
  });

  const occupiedQuery = useQuery({
    queryKey: ['occupied-seats', showTimeId],
    queryFn: () => container.bookings.getOccupiedSeats.execute(showTimeId!),
    enabled: Boolean(showTimeId),
    refetchInterval: 30_000,
  });

  const cinemaQuery = useQuery({
    queryKey: ['cinema', cinemaId],
    queryFn: () => container.cinemas.getById.execute(cinemaId!),
    enabled: Boolean(cinemaId),
  });

  const selectedSeats = useMemo(() => {
    const idSet = new Set(selectedSeatIds);
    return (seatsQuery.data ?? []).filter((seat) => idSet.has(seat.id));
  }, [seatsQuery.data, selectedSeatIds]);

  function handleToggleSeat(seatId: string) {
    setSelectedSeatIds((prev) => {
      if (prev.includes(seatId)) {
        return prev.filter((id) => id !== seatId);
      }
      if (prev.length >= MAX_SEATS_PER_BOOKING) {
        pushToast({
          variant: 'warning',
          title: 'Limite alcanzado',
          description: `Puedes elegir hasta ${MAX_SEATS_PER_BOOKING} butacas por reserva.`,
        });
        return prev;
      }
      return [...prev, seatId];
    });
  }

  function handleRequestBooking() {
    if (!showTimeId) return;

    if (!isAuthenticated) {
      navigate(`/auth/login?redirect=${encodeURIComponent(`/showtimes/${showTimeId}/seats`)}`);
      return;
    }

    setConfirmOpen(true);
  }

  async function handleCreateBooking() {
    if (!showTimeId) return;

    setIsSubmitting(true);
    try {
      const booking = await container.bookings.create.execute({
        showTimeId,
        seatIds: selectedSeatIds,
      });
      setConfirmOpen(false);
      try {
        window.sessionStorage.setItem(LAST_PENDING_BOOKING_KEY, booking.id);
      } catch {
        // Storage optional
      }
      pushToast({
        variant: 'success',
        title: 'Reserva creada',
        description: `Codigo ${booking.code}. Completa el pago antes de que expire la reserva.`,
      });
      navigate(`/bookings/${booking.id}`);
    } catch (err) {
      setConfirmOpen(false);
      const appErr = err instanceof AppError ? err : null;
      if (appErr?.isConflict()) {
        setSelectedSeatIds([]);
        void occupiedQuery.refetch();
      }
      pushToast({
        variant: 'error',
        title: 'No se pudo completar la reserva',
        description: appErr?.message ?? 'Verifica la disponibilidad de tus butacas.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  if (showTimeQuery.isPending || seatsQuery.isPending) {
    return <LoadingState label="Cargando sala y butacas..." />;
  }

  if (showTimeQuery.isError || seatsQuery.isError) {
    const err = showTimeQuery.error ?? seatsQuery.error;
    return (
      <ErrorState
        message={err instanceof AppError ? err.message : 'No pudimos cargar los datos de la funcion.'}
        onRetry={() => {
          void showTimeQuery.refetch();
          void seatsQuery.refetch();
        }}
      />
    );
  }

  const showTime = showTimeQuery.data;
  const seats = seatsQuery.data ?? [];
  const occupiedLabels = occupiedQuery.data?.occupiedSeatLabels ?? [];
  const bookable = canBookShowTime(showTime.startTime);
  const unitPrice = showTime.format?.price ?? 0;
  const estimate = estimateBookingAmounts(unitPrice, selectedSeats.length, env.taxRate);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={state?.movieId ? `/movies/${state.movieId}` : '/'}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--accent-text)] hover:underline"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>{state?.movieId ? 'Volver a la pelicula' : 'Volver a cartelera'}</span>
        </Link>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => void occupiedQuery.refetch()}
          isLoading={occupiedQuery.isFetching}
          loadingLabel="Actualizando..."
        >
          <ArrowsClockwise size={16} aria-hidden="true" />
          <span>Actualizar disponibilidad</span>
        </Button>
      </div>

      <div className="space-y-1 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap items-center gap-2">
          {showTime.format ? <Badge tone="accent">{showTime.format.name}</Badge> : null}
          <Badge tone="neutral">{showTime.room.name}</Badge>
          {cinemaQuery.data ? <Badge tone="neutral">{cinemaQuery.data.name}</Badge> : null}
        </div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
          {state?.movieTitle ? `Seleccion de butacas: ${state.movieTitle}` : 'Seleccion de butacas'}
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Funcion del{' '}
          <span className="capitalize font-medium text-[var(--text-primary)]">
            {formatLimaShortDate(showTime.startTime)}
          </span>{' '}
          a las{' '}
          <span className="tabular-nums font-semibold text-[var(--text-primary)]">
            {formatLimaTime(showTime.startTime)}
          </span>{' '}
          (hora Lima).
        </p>
      </div>

      {!bookable ? (
        <ErrorState
          title="Venta en linea cerrada"
          message="Las reservas en linea deben realizarse al menos 35 minutos antes del inicio de la funcion."
        />
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        <Card className="p-4 sm:p-6">
          {seats.length === 0 ? (
            <ErrorState
              title="Sala sin butacas configuradas"
              message="Esta sala no tiene mapa de asientos registrado."
            />
          ) : (
            <SeatMapGrid
              seats={seats}
              occupiedSeatLabels={occupiedLabels}
              selectedSeatIds={selectedSeatIds}
              maxSeats={MAX_SEATS_PER_BOOKING}
              onToggleSeat={handleToggleSeat}
            />
          )}
        </Card>

        <aside aria-label="Resumen de reserva">
          <Card className="sticky top-24 space-y-5 p-6">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Resumen de compra
            </h2>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-[var(--text-secondary)]">Butacas elegidas</span>
                <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                  {selectedSeats.length > 0
                    ? selectedSeats.map((s) => s.label).join(', ')
                    : 'Ninguna'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--text-secondary)]">Tarifa por entrada</span>
                <span className="tabular-nums font-medium text-[var(--text-primary)]">
                  {unitPrice > 0 ? Money.pen(unitPrice).format() : 'Consultar sede'}
                </span>
              </div>
            </div>

            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Subtotal</span>
                <span className="tabular-nums font-medium">{Money.pen(estimate.subTotal).format()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">
                  Impuesto ({Math.round(env.taxRate * 100)}%)
                </span>
                <span className="tabular-nums font-medium">{Money.pen(estimate.tax).format()}</span>
              </div>
              <div className="flex justify-between border-t border-[var(--border-subtle)] pt-2 text-base font-bold text-[var(--text-primary)]">
                <span>Total estimado</span>
                <span className="tabular-nums text-[var(--accent-text)]">
                  {Money.pen(estimate.total).format()}
                </span>
              </div>
            </div>

            {!isAuthenticated ? (
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-secondary)]">
                Necesitas iniciar sesion para confirmar tu reserva y pasar al pago.
              </div>
            ) : null}

            <Button
              className="w-full"
              size="lg"
              disabled={!bookable || selectedSeats.length === 0}
              isLoading={isSubmitting}
              loadingLabel="Creando reserva..."
              onClick={handleRequestBooking}
            >
              {isAuthenticated ? 'Confirmar reserva' : 'Iniciar sesion para reservar'}
            </Button>
          </Card>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        tone="warning"
        title="Confirmar reserva de butacas"
        description="Se bloquearan tus butacas temporalmente para pasar al pago en Stripe."
        details={[
          `Butacas (${selectedSeats.length}): ${selectedSeats.map((s) => s.label).join(', ')}`,
          `Funcion: ${formatLimaShortDate(showTime.startTime)} a las ${formatLimaTime(showTime.startTime)} (${showTime.room.name})`,
          `Total estimado: ${Money.pen(estimate.total).format()} (incluye IGV)`,
          'Si no completas el pago dentro del plazo limite, la reserva expirara automaticamente.',
        ]}
        confirmLabel="Confirmar y continuar"
        cancelLabel="Revisar butacas"
        isLoading={isSubmitting}
        loadingLabel="Reservando..."
        onConfirm={handleCreateBooking}
      />
    </div>
  );
}
