import type { HttpClientPort } from '@/shared/domain/ports/HttpClientPort';
import type { CheckoutSession } from '../domain/entities/CheckoutSession';
import type { PaymentGatewayPort } from '../domain/ports/PaymentGatewayPort';

interface CheckoutResponseDto {
  sessionId: string;
  url: string;
  expiresAt: string;
}

export class HttpPaymentGateway implements PaymentGatewayPort {
  constructor(private readonly http: HttpClientPort) {}

  public async createCheckout(bookingId: string): Promise<CheckoutSession> {
    const res = await this.http.post<CheckoutResponseDto>(`/api/bookings/${bookingId}/checkout`);
    return {
      sessionId: res.sessionId,
      url: res.url,
      expiresAt: res.expiresAt,
    };
  }
}
