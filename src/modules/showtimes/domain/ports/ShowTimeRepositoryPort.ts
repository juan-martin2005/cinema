import type { SaveShowTimeInput, ShowTime } from '../entities/ShowTime';

export interface ShowTimeRepositoryPort {
  getAll(): Promise<ShowTime[]>;
  getByMovieId(movieId: string): Promise<ShowTime[]>;
  getById(id: string): Promise<ShowTime>;
  create(input: SaveShowTimeInput): Promise<string>;
  update(id: string, input: SaveShowTimeInput): Promise<string>;
}
