import type { HttpClientPort } from '@/shared/domain/ports/HttpClientPort';
import type { ApiResponseDto } from '@/shared/infrastructure/dto/SpringDtos';
import type { CinemaRoom, CreateRoomInput, Seat } from '../domain/entities/RoomAndSeat';
import type { RoomRepositoryPort, SeatRepositoryPort } from '../domain/ports/RoomRepositoryPort';

export interface CinemaRoomResponseDto {
  id: string;
  name: string;
  cinemaId: string;
  format: string[];
  languages: string[];
}

export interface SeatResponseDto {
  id: string;
  row: string;
  number: number;
  posX: number;
  posY: number;
}

export function mapRoomToDomain(dto: CinemaRoomResponseDto): CinemaRoom {
  return {
    id: dto.id,
    name: dto.name,
    cinemaId: dto.cinemaId,
    formats: Array.isArray(dto.format) ? dto.format : [],
    languages: Array.isArray(dto.languages) ? dto.languages : [],
  };
}

export function mapSeatToDomain(dto: SeatResponseDto): Seat {
  return {
    id: dto.id,
    row: dto.row,
    number: dto.number,
    posX: dto.posX,
    posY: dto.posY,
    label: `${dto.row}${dto.number}`,
  };
}

export class HttpRoomRepository implements RoomRepositoryPort {
  constructor(private readonly http: HttpClientPort) {}

  public async getAll(): Promise<CinemaRoom[]> {
    const res = await this.http.get<CinemaRoomResponseDto[]>('/api/cinema-rooms');
    return res.map(mapRoomToDomain);
  }

  public async getById(id: string): Promise<CinemaRoom> {
    const res = await this.http.get<CinemaRoomResponseDto>(`/api/cinema-rooms/${id}`);
    return mapRoomToDomain(res);
  }

  public async create(input: CreateRoomInput): Promise<string> {
    const res = await this.http.post<ApiResponseDto>('/api/cinema-rooms', {
      cinemaId: input.cinemaId,
      name: input.name.trim(),
      seats: input.seats.map((seat) => ({
        rowLetter: seat.rowLetter.trim().toUpperCase(),
        number: seat.number,
        posX: seat.posX,
        posY: seat.posY,
      })),
    });
    return res.message;
  }

  public async updateName(id: string, name: string): Promise<string> {
    const res = await this.http.put<ApiResponseDto>(`/api/cinema-rooms/${id}`, {
      name: name.trim(),
    });
    return res.message;
  }

  public async delete(id: string): Promise<string> {
    const res = await this.http.delete<ApiResponseDto>(`/api/cinema-rooms/${id}`);
    return res.message;
  }
}

export class HttpSeatRepository implements SeatRepositoryPort {
  constructor(private readonly http: HttpClientPort) {}

  public async getByRoomId(roomId: string): Promise<Seat[]> {
    const res = await this.http.get<SeatResponseDto[]>(`/api/seats/room/${roomId}`);
    return res.map(mapSeatToDomain);
  }
}
