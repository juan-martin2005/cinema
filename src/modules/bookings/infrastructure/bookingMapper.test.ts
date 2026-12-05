import { describe, expect, it } from 'vitest';
import { mapBookingToDomain } from './HttpBookingRepository';
import { mapShowTimeToDomain } from '@/modules/showtimes/infrastructure/HttpShowTimeRepository';

describe('Anti-corruption mappers', () => {
  it('maps BookingResponseDto creatAt to domain createdAt', () => {
    const domain = mapBookingToDomain({
      id: 'b-1',
      code: 'RES-100',
      showTimeId: 'st-1',
      userId: 'u-1',
      bookingStatus: 'PENDING',
      paymentStatus: 'UNPAID',
      subTotal: 36,
      tax: 6.48,
      total: 42.48,
      creatAt: '2026-08-22T12:00:00',
      expiredAt: '2026-08-22T12:30:00',
      currency: 'PEN',
      details: [{ id: 'd-1', seatLabel: 'A1', ticketType: 'GENERAL', price: 18 }],
    });

    expect(domain.createdAt).toBe('2026-08-22T12:00:00');
    expect(domain.currency).toBe('PEN');
    expect(domain.details[0].seatLabel).toBe('A1');
  });

  it('maps ShowTimeResponseDto rooms to domain room', () => {
    const domain = mapShowTimeToDomain({
      id: 'st-1',
      rooms: {
        id: 'room-1',
        name: 'Sala 1',
        cinemaId: 'cin-1',
        format: ['2D'],
        languages: [],
      },
      startTime: '2026-08-22T14:00:00',
      endTime: '2026-08-22T16:30:00',
      format: { id: 1, name: '2D Estandar', price: 18 },
    });

    expect(domain.room.name).toBe('Sala 1');
    expect(domain.format?.price).toBe(18);
  });
});
