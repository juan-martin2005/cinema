import type { BookingStatus, PaymentStatus } from '../../domain/entities/Booking';
import {
  getBookingStatusLabel,
  getPaymentStatusLabel,
} from '../../domain/rules/bookingRules';
import { Badge, type BadgeTone } from '@/shared/presentation/components/Badge';

function bookingTone(status: BookingStatus): BadgeTone {
  if (status === 'CONFIRMED' || status === 'USED') return 'success';
  if (status === 'PENDING') return 'warning';
  if (status === 'CANCELLED' || status === 'EXPIRED' || status === 'REFUSED') return 'error';
  return 'neutral';
}

function paymentTone(status: PaymentStatus): BadgeTone {
  if (status === 'PAID') return 'success';
  if (status === 'UNPAID' || status === 'CANCEL_PENDING' || status === 'REFUND_PENDING') {
    return 'warning';
  }
  if (status === 'FAILED') return 'error';
  return 'neutral';
}

export function BookingStatusBadges({
  bookingStatus,
  paymentStatus,
}: {
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge tone={bookingTone(bookingStatus)}>
        Reserva: {getBookingStatusLabel(bookingStatus)}
      </Badge>
      <Badge tone={paymentTone(paymentStatus)}>
        Pago: {getPaymentStatusLabel(paymentStatus)}
      </Badge>
    </div>
  );
}
