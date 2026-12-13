import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { container } from '@/app/di/container';
import type { Booking } from '@/modules/bookings/domain/entities/Booking';
import { isBookingCancellable } from '@/modules/bookings/domain/rules/bookingRules';
import { BookingStatusBadges } from '@/modules/bookings/presentation/components/BookingStatusBadges';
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
import { Pagination } from '@/shared/presentation/components/Pagination';
import { useToastStore } from '@/shared/presentation/stores/toastStore';

type PendingBookingAction =
  | { type: 'reconcile'; booking: Booking }
  | { type: 'cancel'; booking: Booking }
  | null;

type AdminBookingStatusFilter = 'all' | 'pending' | 'confirmed' | 'closed';

export function AdminBookingsPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.pushToast);

  const [page, setPage] = useState(0);
  const [codeInput, setCodeInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<AdminBookingStatusFilter>('all');
  const [foundBooking, setFoundBooking] = useState<Booking | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingBookingAction>(null);
  const [isProcessingAction, setIsProcessingAction] = useState(false);

  const bookingsQuery = useQuery({
    queryKey: ['admin-bookings', page],
    queryFn: () => container.bookings.admin.getPaginated(page, 15),
  });

  const rows = useMemo(() => {
    if (foundBooking) {
      return [foundBooking];
    }
    const items = bookingsQuery.data?.items ?? [];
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
  }, [foundBooking, bookingsQuery.data?.items, statusFilter]);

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

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const code = codeInput.trim();
    if (!code) {
      setFoundBooking(null);
      setSearchError(null);
      return;
    }
    if (code.length < 3) {
      setSearchError('Ingresa al menos 3 caracteres del codigo de reserva.');
      return;
    }
    setSearchError(null);
    try {
      const b = await container.bookings.getDetail.byCode(code);
      setFoundBooking(b);
    } catch (err) {
      setFoundBooking(null);
      setSearchError(err instanceof AppError ? err.message : 'Reserva no encontrada.');
    }
  }

  async function handleConfirmPendingAction() {
    if (!pendingAction) return;
    setIsProcessingAction(true);

    if (pendingAction.type === 'reconcile') {
      try {
        const updated = await container.bookings.admin.confirmPayment(pendingAction.booking.id);
        if (foundBooking?.id === pendingAction.booking.id) setFoundBooking(updated);
        await queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
        pushToast({
          variant: 'success',
          title: 'Pago conciliado',
          description: `Reserva ${updated.code}: ${updated.bookingStatus}.`,
        });
        setPendingAction(null);
      } catch (err) {
        pushToast({
          variant: 'error',
          title: 'No se pudo confirmar',
          description:
            err instanceof AppError
              ? err.message
              : 'Stripe no ha confirmado un pago valido para esta reserva.',
        });
        setPendingAction(null);
      } finally {
        setIsProcessingAction(false);
      }
      return;
    }

    try {
      const updated = await container.bookings.cancel.execute(pendingAction.booking.id);
      if (foundBooking?.id === pendingAction.booking.id) setFoundBooking(updated);
      await queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
      pushToast({
        variant: 'info',
        title: 'Reserva cancelada',
        description: `Estado del pago: ${updated.paymentStatus}.`,
      });
      setPendingAction(null);
    } catch (err) {
      pushToast({
        variant: 'error',
        title: 'Error al cancelar',
        description: err instanceof AppError ? err.message : 'No fue posible cancelar.',
      });
      setPendingAction(null);
    } finally {
      setIsProcessingAction(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1 border-b border-[var(--border-subtle)] pb-4">
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Reservas</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Listado global ordenado por fecha descendente. La confirmacion consulta y reconcilia con
          Stripe (devuelve 409 si no esta pagada).
        </p>
      </div>

      <Card className="space-y-4 p-4">
        <form onSubmit={handleSearch} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="flex-1">
            <Input
              label="Buscar por codigo de reserva"
              placeholder="Ejemplo: BKG-77EFF24A"
              value={codeInput}
              error={searchError ?? undefined}
              onChange={(e) => {
                setCodeInput(e.target.value);
                setSearchError(null);
                if (!e.target.value.trim()) {
                  setFoundBooking(null);
                }
              }}
            />
          </div>
          <div className="flex gap-2 sm:pt-7">
            <Button type="submit" variant="secondary">
              Buscar
            </Button>
            {foundBooking ? (
              <Button
                variant="ghost"
                onClick={() => {
                  setCodeInput('');
                  setFoundBooking(null);
                  setSearchError(null);
                }}
              >
                Ver todas
              </Button>
            ) : null}
          </div>
        </form>

        {!foundBooking && bookingsQuery.isSuccess && bookingsQuery.data.items.length > 0 ? (
          <div
            className="flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-3"
            role="group"
            aria-label="Filtrar reservas en pagina actual"
          >
            {(
              [
                { key: 'all', label: 'Todas' },
                { key: 'pending', label: 'Pendientes' },
                { key: 'confirmed', label: 'Confirmadas' },
                { key: 'closed', label: 'Canceladas / Expiradas' },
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

      {bookingsQuery.isPending && !foundBooking ? (
        <LoadingState label="Cargando reservas..." />
      ) : null}

      {bookingsQuery.isError && !foundBooking ? (
        <ErrorState
          message={
            bookingsQuery.error instanceof AppError
              ? bookingsQuery.error.message
              : 'Error cargando reservas.'
          }
          onRetry={() => void bookingsQuery.refetch()}
        />
      ) : null}

      {!bookingsQuery.isPending && rows.length === 0 ? (
        <EmptyState
          title={
            statusFilter === 'all'
              ? 'Sin reservas registradas'
              : 'No hay reservas con ese estado en esta pagina'
          }
          description={
            statusFilter === 'all'
              ? 'Las reservas realizadas por los clientes apareceran aqui.'
              : 'Prueba limpiando el filtro o cambiando de pagina.'
          }
          action={
            statusFilter !== 'all' ? (
              <Button variant="secondary" onClick={() => setStatusFilter('all')}>
                Ver todas
              </Button>
            ) : undefined
          }
        />
      ) : null}

      {rows.length > 0 ? (
        <>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-4 py-3">Codigo</th>
                    <th className="px-4 py-3">Fecha</th>
                    <th className="px-4 py-3">Estados</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {rows.map((booking) => (
                    <tr key={booking.id}>
                      <td className="tabular-nums px-4 py-3 font-semibold">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/bookings/${booking.id}`}
                            className="text-[var(--accent-text)] hover:underline"
                          >
                            {booking.code}
                          </Link>
                          <button
                            type="button"
                            onClick={() => void handleCopyCode(booking.code)}
                            aria-label={`Copiar codigo ${booking.code}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                          >
                            <Copy size={13} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                      <td className="tabular-nums px-4 py-3 text-[var(--text-secondary)]">
                        {formatLimaDateTime(booking.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <BookingStatusBadges
                          bookingStatus={booking.bookingStatus}
                          paymentStatus={booking.paymentStatus}
                        />
                      </td>
                      <td className="tabular-nums px-4 py-3 font-semibold">
                        {Money.pen(booking.total).format()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-2">
                          {booking.bookingStatus === 'PENDING' ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => setPendingAction({ type: 'reconcile', booking })}
                            >
                              Conciliar Stripe
                            </Button>
                          ) : null}
                          {isBookingCancellable(booking) ? (
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => setPendingAction({ type: 'cancel', booking })}
                            >
                              Cancelar
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {!foundBooking && bookingsQuery.data ? (
            <Pagination
              page={bookingsQuery.data.page}
              totalPages={bookingsQuery.data.totalPages}
              onPageChange={setPage}
            />
          ) : null}
        </>
      ) : null}

      <ConfirmDialog
        open={Boolean(pendingAction)}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null);
        }}
        tone={pendingAction?.type === 'cancel' ? 'danger' : 'warning'}
        title={
          pendingAction?.type === 'cancel'
            ? 'Cancelar reserva como administrador'
            : 'Conciliar pago con Stripe'
        }
        description={
          pendingAction?.type === 'cancel'
            ? `Vas a cancelar la reserva ${pendingAction.booking.code}.`
            : pendingAction
              ? `Se consultara a Stripe para validar el pago de ${pendingAction.booking.code}.`
              : ''
        }
        details={
          pendingAction?.type === 'cancel'
            ? [
                'Se liberaran todas las butacas asociadas a esta reserva.',
                'Si la reserva ya fue cobrada, el backend iniciara el reembolso correspondiente.',
              ]
            : [
                'Si Stripe confirma que la sesion esta pagada, la reserva pasara a estado CONFIRMADA.',
                'Si el pago no fue completado en Stripe, la operacion devolvera conflicto (409).',
              ]
        }
        confirmLabel={
          pendingAction?.type === 'cancel' ? 'Si, cancelar reserva' : 'Conciliar ahora'
        }
        cancelLabel="Volver"
        isLoading={isProcessingAction}
        loadingLabel="Procesando..."
        onConfirm={handleConfirmPendingAction}
      />
    </div>
  );
}
