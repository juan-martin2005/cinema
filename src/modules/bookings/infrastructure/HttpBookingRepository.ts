import type { HttpClientPort } from '@/shared/domain/ports/HttpClientPort';
import type { PageResult } from '@/shared/domain/models/PageResult';
import {
  mapSpringPagedModel,
  type SpringPagedModelDto,
} from '@/shared/infrastructure/dto/SpringDtos';
import type {
  Booking,
  BookingStatus,
  CreateBookingInput,
  OccupiedSeats,
  PaymentStatus,
} from '../domain/entities/Booking';
import type { BookingRepositoryPort } from '../domain/ports/BookingRepositoryPort';

export interface BookingDetailResponseDto {
  id: string;
  seatLabel: string;
  ticketType: string;
  price: number;
}

export interface BookingResponseDto {
  id: string;
  code: string;
  showTimeId: string;
  userId: string;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
  subTotal: number;
  tax: number;
  total: number;
  creatAt: string;
  expiredAt: string | null;
  currency: string;
  details: BookingDetailResponseDto[];
}

interface OccupiedSeatsResponseDto {
  showTimeId: string;
  occupiedSeatLabels: string[];
  occupiedCount: number;
}

/**
 * Anti-corruption mapper: translates backend field "creatAt" into domain "createdAt".
 */
export function mapBookingToDomain(dto: BookingResponseDto): Booking {
  return {
    id: dto.id,
    code: dto.code,
    showTimeId: dto.showTimeId,
    userId: dto.userId,
    bookingStatus: dto.bookingStatus,
    paymentStatus: dto.paymentStatus,
    subTotal: Number(dto.subTotal),
    tax: Number(dto.tax),
    total: Number(dto.total),
    createdAt: dto.creatAt,
    expiredAt: dto.expiredAt ?? null,
    currency: 'PEN',
    details: Array.isArray(dto.details)
      ? dto.details.map((d) => ({
          id: d.id,
          seatLabel: d.seatLabel,
          ticketType: d.ticketType,
          price: Number(d.price),
        }))
      : [],
  };
}

export class HttpBookingRepository implements BookingRepositoryPort {
  constructor(private readonly http: HttpClientPort) {}

  public async create(input: CreateBookingInput): Promise<Booking> {
    const res = await this.http.post<BookingResponseDto>('/api/bookings', {
      showTimeId: input.showTimeId,
      seatIds: input.seatIds,
    });
    return mapBookingToDomain(res);
  }

  public async getMyBookings(): Promise<Booking[]> {
    const res = await this.http.get<BookingResponseDto[]>('/api/bookings/my-bookings');
    return res.map(mapBookingToDomain);
  }

  public async getById(id: string): Promise<Booking> {
    const res = await this.http.get<BookingResponseDto>(`/api/bookings/${id}`);
    return mapBookingToDomain(res);
  }

  public async getByCode(code: string): Promise<Booking> {
    const res = await this.http.get<BookingResponseDto>(`/api/bookings/code/${encodeURIComponent(code)}`);
    return mapBookingToDomain(res);
  }

  public async getOccupiedSeats(showTimeId: string): Promise<OccupiedSeats> {
    const res = await this.http.get<OccupiedSeatsResponseDto>(
      `/api/bookings/showtime/${showTimeId}/occupied-seats`,
    );
    return {
      showTimeId: res.showTimeId,
      occupiedSeatLabels: Array.isArray(res.occupiedSeatLabels) ? res.occupiedSeatLabels : [],
      occupiedCount: res.occupiedCount ?? 0,
    };
  }

  public async cancel(id: string): Promise<Booking> {
    const res = await this.http.put<BookingResponseDto>(`/api/bookings/${id}/cancel`);
    return mapBookingToDomain(res);
  }

  public async getAllAdmin(): Promise<Booking[]> {
    const res = await this.http.get<BookingResponseDto[]>('/api/bookings');
    return res.map(mapBookingToDomain);
  }

  public async getPaginatedAdmin(page: number, size: number): Promise<PageResult<Booking>> {
    const res = await this.http.get<SpringPagedModelDto<BookingResponseDto>>(
      '/api/bookings/paginated',
      { params: { page, size } },
    );
    return mapSpringPagedModel(res, mapBookingToDomain);
  }

  public async confirmAdmin(id: string): Promise<Booking> {
    const res = await this.http.put<BookingResponseDto>(`/api/bookings/${id}/confirm`);
    return mapBookingToDomain(res);
  }
}
