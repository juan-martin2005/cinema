import { AppError } from '@/shared/domain/errors/AppError';
import type { PageResult } from '@/shared/domain/models/PageResult';
import type { Booking, CreateBookingInput, OccupiedSeats } from '../domain/entities/Booking';
import type { BookingRepositoryPort } from '../domain/ports/BookingRepositoryPort';
import { validateSeatSelectionCount } from '../domain/rules/bookingRules';

export class CreateBookingUseCase {
  constructor(private readonly bookingRepository: BookingRepositoryPort) {}

  public async execute(input: CreateBookingInput): Promise<Booking> {
    const validationError = validateSeatSelectionCount(input.seatIds);
    if (validationError) {
      throw new AppError({
        status: 400,
        title: 'Seleccion invalida',
        message: validationError,
      });
    }
    return this.bookingRepository.create(input);
  }
}

export class GetMyBookingsUseCase {
  constructor(private readonly bookingRepository: BookingRepositoryPort) {}

  public execute(): Promise<Booking[]> {
    return this.bookingRepository.getMyBookings();
  }
}

export class GetBookingDetailUseCase {
  constructor(private readonly bookingRepository: BookingRepositoryPort) {}

  public byId(id: string): Promise<Booking> {
    return this.bookingRepository.getById(id);
  }

  public byCode(code: string): Promise<Booking> {
    return this.bookingRepository.getByCode(code.trim());
  }
}

export class GetOccupiedSeatsUseCase {
  constructor(private readonly bookingRepository: BookingRepositoryPort) {}

  public execute(showTimeId: string): Promise<OccupiedSeats> {
    return this.bookingRepository.getOccupiedSeats(showTimeId);
  }
}

export class CancelBookingUseCase {
  constructor(private readonly bookingRepository: BookingRepositoryPort) {}

  public execute(id: string): Promise<Booking> {
    return this.bookingRepository.cancel(id);
  }
}

export class AdminBookingUseCases {
  constructor(private readonly bookingRepository: BookingRepositoryPort) {}

  public getPaginated(page: number, size: number): Promise<PageResult<Booking>> {
    return this.bookingRepository.getPaginatedAdmin(page, size);
  }

  public confirmPayment(id: string): Promise<Booking> {
    return this.bookingRepository.confirmAdmin(id);
  }
}
