import type { PageResult } from '@/shared/domain/models/PageResult';
import type { Movie, SaveMovieInput } from '../entities/Movie';

export interface MovieSearchParams {
  page?: number;
  size?: number;
  title?: string;
  genre?: string;
}

export interface MovieRepositoryPort {
  search(params: MovieSearchParams): Promise<PageResult<Movie>>;
  getById(id: string): Promise<Movie>;
  create(input: SaveMovieInput): Promise<string>;
  update(id: string, input: SaveMovieInput): Promise<string>;
}
