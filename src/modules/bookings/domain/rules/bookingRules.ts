import { roundCurrency } from '@/shared/domain/value-objects/Money';
import { secondsUntil } from '@/shared/domain/value-objects/LimaDateTime';
import type { Booking, BookingStatus, PaymentStatus } from '../entities/Booking';

export const MAX_SEATS_PER_BOOKING = 10;

export interface BookingAmountEstimate {
  subTotal: number;
  tax: number;
  total: number;
}

export function validateSeatSelectionCount(seatIds: string[]): string | null {
  if (seatIds.length === 0) {
    return 'Selecciona al menos una butaca para continuar.';
  }
  if (seatIds.length > MAX_SEATS_PER_BOOKING) {
    return `Puedes reservar un maximo de ${MAX_SEATS_PER_BOOKING} butacas por compra.`;
  }
  return null;
}

export function estimateBookingAmounts(
  unitPrice: number,
  seatCount: number,
  taxRate = 0.18,
): BookingAmountEstimate {
  const subTotal = roundCurrency(unitPrice * seatCount);
  const tax = roundCurrency(subTotal * taxRate);
  const total = roundCurrency(subTotal + tax);
  return { subTotal, tax, total };
}

export function isBookingPayable(booking: Booking, now: Date = new Date()): boolean {
  if (booking.bookingStatus !== 'PENDING') return false;
  if (booking.paymentStatus !== 'UNPAID' && booking.paymentStatus !== 'FAILED') return false;
  if (!booking.expiredAt) return true;
  return secondsUntil(booking.expiredAt, now) > 0;
}

export function isBookingCancellable(booking: Booking): boolean {
  return (
    booking.bookingStatus === 'PENDING' ||
    booking.bookingStatus === 'CONFIRMED'
  ) &&
    booking.paymentStatus !== 'CANCEL_PENDING' &&
    booking.paymentStatus !== 'REFUND_PENDING' &&
    booking.paymentStatus !== 'REFUNDED';
}

export function getBookingStatusLabel(status: BookingStatus): string {
  const labels: Record<BookingStatus, string> = {
    PENDING: 'Pendiente de pago',
    CONFIRMED: 'Confirmada',
    CANCELLED: 'Cancelada',
    EXPIRED: 'Expirada',
    USED: 'Utilizada',
    REFUSED: 'Rechazada',
  };
  return labels[status] ?? status;
}

export function getPaymentStatusLabel(status: PaymentStatus): string {
  const labels: Record<PaymentStatus, string> = {
    UNPAID: 'Sin pagar',
    PAID: 'Pagado',
    CANCEL_PENDING: 'Cancelacion en proceso',
    REFUND_PENDING: 'Reembolso en proceso',
    REFUNDED: 'Reembolsado',
    FAILED: 'Pago fallido',
  };
  return labels[status] ?? status;
}
