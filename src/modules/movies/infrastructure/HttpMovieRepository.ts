import type { HttpClientPort } from '@/shared/domain/ports/HttpClientPort';
import type { PageResult } from '@/shared/domain/models/PageResult';
import {
  mapSpringPagedModel,
  type ApiResponseDto,
  type SpringPagedModelDto,
} from '@/shared/infrastructure/dto/SpringDtos';
import {
  mapShowTimeToDomain,
  type ShowTimeResponseDto,
} from '@/modules/showtimes/infrastructure/HttpShowTimeRepository';
import type { Movie, SaveMovieInput } from '../domain/entities/Movie';
import type { MovieRepositoryPort, MovieSearchParams } from '../domain/ports/MovieRepositoryPort';

interface FunctionCinemaResponseDto {
  cinemaId: string;
  functions: ShowTimeResponseDto[];
}

interface MovieResponseDto {
  id: string;
  title: string;
  description: string;
  posterUrl: string;
  classification: string;
  duration: number;
  genre: string;
  cinemas?: FunctionCinemaResponseDto[] | null;
  isNewRelease: boolean;
  isPreSale: boolean;
  openingDate: string | null;
}

export function mapMovieToDomain(dto: MovieResponseDto): Movie {
  return {
    id: dto.id,
    title: dto.title,
    description: dto.description,
    posterUrl: dto.posterUrl,
    classification: dto.classification,
    durationMinutes: dto.duration,
    genre: dto.genre,
    cinemas: Array.isArray(dto.cinemas)
      ? dto.cinemas.map((group) => ({
          cinemaId: group.cinemaId,
          functions: Array.isArray(group.functions)
            ? group.functions.map(mapShowTimeToDomain)
            : [],
        }))
      : [],
    isNewRelease: Boolean(dto.isNewRelease),
    isPreSale: Boolean(dto.isPreSale),
    openingDate: dto.openingDate ?? null,
  };
}

function buildMovieFormData(input: SaveMovieInput): FormData {
  const formData = new FormData();
  const moviePayload = {
    title: input.title.trim(),
    description: input.description.trim(),
    classification: input.classification.trim(),
    duration: input.duration,
    genre: input.genre.trim(),
    isNewRelease: input.isNewRelease,
    isPreSale: input.isPreSale,
    openingDate: input.openingDate && input.openingDate.trim() ? input.openingDate : null,
  };

  formData.append(
    'movieRequest',
    new Blob([JSON.stringify(moviePayload)], { type: 'application/json' }),
  );
  if (input.posterFile) {
    formData.append('file', input.posterFile);
  }
  return formData;
}

export class HttpMovieRepository implements MovieRepositoryPort {
  constructor(private readonly http: HttpClientPort) {}

  public async search(params: MovieSearchParams): Promise<PageResult<Movie>> {
    const res = await this.http.get<SpringPagedModelDto<MovieResponseDto>>('/api/movies', {
      params: {
        page: params.page ?? 0,
        size: params.size ?? 20,
        title: params.title?.trim() || undefined,
        genre: params.genre?.trim() || undefined,
      },
    });
    return mapSpringPagedModel(res, mapMovieToDomain);
  }

  public async getById(id: string): Promise<Movie> {
    const res = await this.http.get<MovieResponseDto>(`/api/movies/${id}`);
    return mapMovieToDomain(res);
  }

  public async create(input: SaveMovieInput): Promise<string> {
    const res = await this.http.post<ApiResponseDto>(
      '/api/movies/create',
      buildMovieFormData(input),
    );
    return res.message;
  }

  public async update(id: string, input: SaveMovieInput): Promise<string> {
    const res = await this.http.put<ApiResponseDto>(
      `/api/movies/update/${id}`,
      buildMovieFormData(input),
    );
    return res.message;
  }
}
