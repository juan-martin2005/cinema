import type { PageResult } from '@/shared/domain/models/PageResult';
import type { Cinema, Format, SaveCinemaInput, SaveFormatInput } from '../entities/Cinema';

export interface CinemaSearchParams {
  page?: number;
  size?: number;
  city?: string;
  name?: string;
}

export interface CinemaRepositoryPort {
  getAll(): Promise<Cinema[]>;
  search(params: CinemaSearchParams): Promise<PageResult<Cinema>>;
  getById(id: string): Promise<Cinema>;
  create(input: SaveCinemaInput): Promise<string>;
  update(id: string, input: SaveCinemaInput): Promise<string>;
  delete(id: string): Promise<string>;
}

export interface FormatRepositoryPort {
  getAll(): Promise<Format[]>;
  getById(id: number): Promise<Format>;
  create(input: SaveFormatInput): Promise<string>;
  update(id: number, input: SaveFormatInput): Promise<string>;
  delete(id: number): Promise<string>;
}
