import type { PageResult } from '@/shared/domain/models/PageResult';
import type { Cinema, Format, SaveCinemaInput, SaveFormatInput } from '../domain/entities/Cinema';
import type {
  CinemaRepositoryPort,
  CinemaSearchParams,
  FormatRepositoryPort,
} from '../domain/ports/CinemaRepositoryPort';

export class GetCinemasUseCase {
  constructor(private readonly cinemaRepository: CinemaRepositoryPort) {}

  public execute(): Promise<Cinema[]> {
    return this.cinemaRepository.getAll();
  }
}

export class SearchCinemasUseCase {
  constructor(private readonly cinemaRepository: CinemaRepositoryPort) {}

  public execute(params: CinemaSearchParams): Promise<PageResult<Cinema>> {
    return this.cinemaRepository.search(params);
  }
}

export class GetCinemaByIdUseCase {
  constructor(private readonly cinemaRepository: CinemaRepositoryPort) {}

  public execute(id: string): Promise<Cinema> {
    return this.cinemaRepository.getById(id);
  }
}

export class SaveCinemaUseCase {
  constructor(private readonly cinemaRepository: CinemaRepositoryPort) {}

  public create(input: SaveCinemaInput): Promise<string> {
    return this.cinemaRepository.create(input);
  }

  public update(id: string, input: SaveCinemaInput): Promise<string> {
    return this.cinemaRepository.update(id, input);
  }

  public delete(id: string): Promise<string> {
    return this.cinemaRepository.delete(id);
  }
}

export class ManageFormatUseCase {
  constructor(private readonly formatRepository: FormatRepositoryPort) {}

  public getAll(): Promise<Format[]> {
    return this.formatRepository.getAll();
  }

  public create(input: SaveFormatInput): Promise<string> {
    return this.formatRepository.create(input);
  }

  public update(id: number, input: SaveFormatInput): Promise<string> {
    return this.formatRepository.update(id, input);
  }

  public delete(id: number): Promise<string> {
    return this.formatRepository.delete(id);
  }
}
