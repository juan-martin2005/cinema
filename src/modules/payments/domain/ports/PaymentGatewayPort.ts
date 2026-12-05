import type { CheckoutSession } from '../entities/CheckoutSession';

export interface PaymentGatewayPort {
  createCheckout(bookingId: string): Promise<CheckoutSession>;
}
