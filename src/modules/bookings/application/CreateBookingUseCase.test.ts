import { describe, expect, it, vi } from 'vitest';
import { CreateBookingUseCase } from './BookingUseCases';
import type { BookingRepositoryPort } from '../domain/ports/BookingRepositoryPort';
import { AppError } from '@/shared/domain/errors/AppError';

describe('CreateBookingUseCase', () => {
  it('rejects empty seat selection without calling repository', async () => {
    const createMock = vi.fn();
    const repo = { create: createMock } as unknown as BookingRepositoryPort;
    const useCase = new CreateBookingUseCase(repo);

    await expect(useCase.execute({ showTimeId: 'st-1', seatIds: [] })).rejects.toBeInstanceOf(
      AppError,
    );
    expect(createMock).not.toHaveBeenCalled();
  });

  it('delegates valid seat selection to repository', async () => {
    const expected = { id: 'b-1', code: 'RES-1' };
    const createMock = vi.fn().mockResolvedValue(expected);
    const repo = { create: createMock } as unknown as BookingRepositoryPort;
    const useCase = new CreateBookingUseCase(repo);

    const result = await useCase.execute({ showTimeId: 'st-1', seatIds: ['s-1', 's-2'] });
    expect(result).toEqual(expected);
    expect(createMock).toHaveBeenCalledWith({ showTimeId: 'st-1', seatIds: ['s-1', 's-2'] });
  });
});
