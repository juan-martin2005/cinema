import type { CheckoutSession } from '../domain/entities/CheckoutSession';
import type { PaymentGatewayPort } from '../domain/ports/PaymentGatewayPort';

export class StartBookingCheckoutUseCase {
  constructor(private readonly paymentGateway: PaymentGatewayPort) {}

  public execute(bookingId: string): Promise<CheckoutSession> {
    return this.paymentGateway.createCheckout(bookingId);
  }
}
