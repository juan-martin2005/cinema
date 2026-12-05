import { AppError } from '@/shared/domain/errors/AppError';
import type { SaveShowTimeInput, ShowTime } from '../domain/entities/ShowTime';
import type { ShowTimeRepositoryPort } from '../domain/ports/ShowTimeRepositoryPort';
import { isValidShowTimeStartHour } from '../domain/rules/showTimeRules';

export class GetShowTimeUseCase {
  constructor(private readonly showTimeRepository: ShowTimeRepositoryPort) {}

  public getAll(): Promise<ShowTime[]> {
    return this.showTimeRepository.getAll();
  }

  public getByMovieId(movieId: string): Promise<ShowTime[]> {
    return this.showTimeRepository.getByMovieId(movieId);
  }

  public getById(id: string): Promise<ShowTime> {
    return this.showTimeRepository.getById(id);
  }
}

export class ManageShowTimeUseCase {
  constructor(private readonly showTimeRepository: ShowTimeRepositoryPort) {}

  private validateHour(startTime: string): void {
    if (!isValidShowTimeStartHour(startTime)) {
      throw new AppError({
        status: 400,
        title: 'Horario fuera de rango',
        message: 'Las funciones solo pueden iniciar entre las 10:00 y las 22:59 (hora Lima).',
      });
    }
  }

  public create(input: SaveShowTimeInput): Promise<string> {
    this.validateHour(input.startTime);
    return this.showTimeRepository.create(input);
  }

  public update(id: string, input: SaveShowTimeInput): Promise<string> {
    this.validateHour(input.startTime);
    return this.showTimeRepository.update(id, input);
  }
}
