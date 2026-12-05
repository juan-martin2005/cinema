import type { ShowTime } from '@/modules/showtimes/domain/entities/ShowTime';

export interface MovieCinemaSchedule {
  cinemaId: string;
  functions: ShowTime[];
}

export interface Movie {
  id: string;
  title: string;
  description: string;
  posterUrl: string;
  classification: string;
  durationMinutes: number;
  genre: string;
  cinemas: MovieCinemaSchedule[];
  isNewRelease: boolean;
  isPreSale: boolean;
  openingDate: string | null;
}

export interface SaveMovieInput {
  title: string;
  description: string;
  classification: string;
  duration: number;
  genre: string;
  isNewRelease: boolean;
  isPreSale: boolean;
  openingDate: string | null;
  posterFile?: File | null;
}
