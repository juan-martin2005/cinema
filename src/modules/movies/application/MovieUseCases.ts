import { AppError } from '@/shared/domain/errors/AppError';
import type { PageResult } from '@/shared/domain/models/PageResult';
import type { Movie, SaveMovieInput } from '../domain/entities/Movie';
import type { MovieRepositoryPort, MovieSearchParams } from '../domain/ports/MovieRepositoryPort';

const MAX_POSTER_BYTES = 5 * 1024 * 1024;

export class SearchMoviesUseCase {
  constructor(private readonly movieRepository: MovieRepositoryPort) {}

  public execute(params: MovieSearchParams): Promise<PageResult<Movie>> {
    return this.movieRepository.search(params);
  }
}

export class GetMovieDetailUseCase {
  constructor(private readonly movieRepository: MovieRepositoryPort) {}

  public execute(id: string): Promise<Movie> {
    return this.movieRepository.getById(id);
  }
}

export class SaveMovieUseCase {
  constructor(private readonly movieRepository: MovieRepositoryPort) {}

  private validatePoster(file: File | null | undefined, required: boolean): void {
    if (required && !file) {
      throw new AppError({
        status: 400,
        title: 'Imagen requerida',
        message: 'Debes seleccionar un poster para crear la pelicula.',
      });
    }
    if (file && file.size > MAX_POSTER_BYTES) {
      throw new AppError({
        status: 400,
        title: 'Archivo demasiado grande',
        message: 'El poster no puede superar los 5 MB.',
      });
    }
  }

  public create(input: SaveMovieInput): Promise<string> {
    this.validatePoster(input.posterFile, true);
    return this.movieRepository.create(input);
  }

  public update(id: string, input: SaveMovieInput): Promise<string> {
    this.validatePoster(input.posterFile, false);
    return this.movieRepository.update(id, input);
  }
}
