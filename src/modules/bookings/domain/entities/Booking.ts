export type BookingStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'USED'
  | 'REFUSED';

export type PaymentStatus =
  | 'UNPAID'
  | 'PAID'
  | 'CANCEL_PENDING'
  | 'REFUND_PENDING'
  | 'REFUNDED'
  | 'FAILED';

export interface BookingDetail {
  id: string;
  seatLabel: string;
  ticketType: string;
  price: number;
}

export interface Booking {
  id: string;
  code: string;
  showTimeId: string;
  userId: string;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
  subTotal: number;
  tax: number;
  total: number;
  createdAt: string;
  expiredAt: string | null;
  currency: 'PEN';
  details: BookingDetail[];
}

export interface OccupiedSeats {
  showTimeId: string;
  occupiedSeatLabels: string[];
  occupiedCount: number;
}

export interface CreateBookingInput {
  showTimeId: string;
  seatIds: string[];
}
