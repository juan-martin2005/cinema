import type { HttpClientPort } from '@/shared/domain/ports/HttpClientPort';
import type { ApiResponseDto } from '@/shared/infrastructure/dto/SpringDtos';
import {
  mapFormatToDomain,
  type FormatResponseDto,
} from '@/modules/cinemas/infrastructure/HttpCinemaRepository';
import {
  mapRoomToDomain,
  type CinemaRoomResponseDto,
} from '@/modules/rooms/infrastructure/HttpRoomRepository';
import type { SaveShowTimeInput, ShowTime } from '../domain/entities/ShowTime';
import type { ShowTimeRepositoryPort } from '../domain/ports/ShowTimeRepositoryPort';

export interface ShowTimeResponseDto {
  id: string;
  rooms: CinemaRoomResponseDto;
  startTime: string;
  endTime: string;
  format: FormatResponseDto | null;
}

export function mapShowTimeToDomain(dto: ShowTimeResponseDto): ShowTime {
  return {
    id: dto.id,
    room: mapRoomToDomain(dto.rooms),
    startTime: dto.startTime,
    endTime: dto.endTime,
    format: dto.format ? mapFormatToDomain(dto.format) : null,
  };
}

export class HttpShowTimeRepository implements ShowTimeRepositoryPort {
  constructor(private readonly http: HttpClientPort) {}

  public async getAll(): Promise<ShowTime[]> {
    const res = await this.http.get<ShowTimeResponseDto[]>('/api/show-times');
    return res.map(mapShowTimeToDomain);
  }

  public async getByMovieId(movieId: string): Promise<ShowTime[]> {
    const res = await this.http.get<ShowTimeResponseDto[]>('/api/show-times/movie', {
      params: { movieId },
    });
    return res.map(mapShowTimeToDomain);
  }

  public async getById(id: string): Promise<ShowTime> {
    const res = await this.http.get<ShowTimeResponseDto>(`/api/show-times/${id}`);
    return mapShowTimeToDomain(res);
  }

  public async create(input: SaveShowTimeInput): Promise<string> {
    const res = await this.http.post<ApiResponseDto>('/api/show-times', {
      movieId: input.movieId,
      cinemaRoomId: input.cinemaRoomId,
      formatId: input.formatId,
      startTime: input.startTime,
    });
    return res.message;
  }

  public async update(id: string, input: SaveShowTimeInput): Promise<string> {
    const res = await this.http.put<ApiResponseDto>(`/api/show-times/${id}`, {
      movieId: input.movieId,
      cinemaRoomId: input.cinemaRoomId,
      formatId: input.formatId,
      startTime: input.startTime,
    });
    return res.message;
  }
}
