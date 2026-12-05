import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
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
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/shared/presentation/components/DataStateView';
import { Input } from '@/shared/presentation/components/Input';
import { Pagination } from '@/shared/presentation/components/Pagination';
import { useToastStore } from '@/shared/presentation/stores/toastStore';

export function AdminBookingsPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.pushToast);

  const [page, setPage] = useState(0);
  const [codeInput, setCodeInput] = useState('');
  const [foundBooking, setFoundBooking] = useState<Booking | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const bookingsQuery = useQuery({
    queryKey: ['admin-bookings', page],
    queryFn: () => container.bookings.admin.getPaginated(page, 15),
  });

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const code = codeInput.trim();
    if (!code) {
      setFoundBooking(null);
      setSearchError(null);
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

  async function handleReconcile(id: string) {
    setBusyId(id);
    try {
      const updated = await container.bookings.admin.confirmPayment(id);
      if (foundBooking?.id === id) setFoundBooking(updated);
      await queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
      pushToast({
        variant: 'success',
        title: 'Pago conciliado',
        description: `Reserva ${updated.code}: ${updated.bookingStatus}.`,
      });
    } catch (err) {
      pushToast({
        variant: 'error',
        title: 'No se pudo confirmar',
        description:
          err instanceof AppError
            ? err.message
            : 'Stripe no ha confirmado un pago valido para esta reserva.',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancel(id: string) {
    setBusyId(id);
    try {
      const updated = await container.bookings.cancel.execute(id);
      if (foundBooking?.id === id) setFoundBooking(updated);
      await queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
      pushToast({
        variant: 'info',
        title: 'Reserva cancelada',
        description: `Estado del pago: ${updated.paymentStatus}.`,
      });
    } catch (err) {
      pushToast({
        variant: 'error',
        title: 'Error al cancelar',
        description: err instanceof AppError ? err.message : 'No fue posible cancelar.',
      });
    } finally {
      setBusyId(null);
    }
  }

  const rows = foundBooking ? [foundBooking] : (bookingsQuery.data?.items ?? []);

  return (
    <div className="space-y-6">
      <div className="space-y-1 border-b border-[var(--border-subtle)] pb-4">
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Reservas</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Listado global ordenado por fecha descendente. La confirmacion consulta y reconcilia con
          Stripe (devuelve 409 si no esta pagada).
        </p>
      </div>

      <Card className="p-4">
        <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label="Buscar por codigo de reserva"
              placeholder="Ingresa el codigo exacto..."
              value={codeInput}
              onChange={(e) => {
                setCodeInput(e.target.value);
                if (!e.target.value.trim()) {
                  setFoundBooking(null);
                  setSearchError(null);
                }
              }}
            />
          </div>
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
        </form>
        {searchError ? (
          <p role="alert" className="mt-2 text-sm text-[var(--status-error-fg)]">
            {searchError}
          </p>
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
          title="Sin reservas registradas"
          description="Las reservas realizadas por los clientes apareceran aqui."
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
                        <Link
                          to={`/bookings/${booking.id}`}
                          className="text-[var(--accent-text)] hover:underline"
                        >
                          {booking.code}
                        </Link>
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
                              isLoading={busyId === booking.id}
                              onClick={() => handleReconcile(booking.id)}
                            >
                              Conciliar Stripe
                            </Button>
                          ) : null}
                          {isBookingCancellable(booking) ? (
                            <Button
                              variant="danger"
                              size="sm"
                              isLoading={busyId === booking.id}
                              onClick={() => handleCancel(booking.id)}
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
    </div>
  );
}
