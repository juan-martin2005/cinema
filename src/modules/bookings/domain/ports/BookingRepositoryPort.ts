import type { PageResult } from '@/shared/domain/models/PageResult';
import type { Booking, CreateBookingInput, OccupiedSeats } from '../entities/Booking';

export interface BookingRepositoryPort {
  create(input: CreateBookingInput): Promise<Booking>;
  getMyBookings(): Promise<Booking[]>;
  getById(id: string): Promise<Booking>;
  getByCode(code: string): Promise<Booking>;
  getOccupiedSeats(showTimeId: string): Promise<OccupiedSeats>;
  cancel(id: string): Promise<Booking>;
  getAllAdmin(): Promise<Booking[]>;
  getPaginatedAdmin(page: number, size: number): Promise<PageResult<Booking>>;
  confirmAdmin(id: string): Promise<Booking>;
}
