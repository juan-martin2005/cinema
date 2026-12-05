import type { HttpClientPort } from '@/shared/domain/ports/HttpClientPort';
import type { PageResult } from '@/shared/domain/models/PageResult';
import {
  mapSpringPagedModel,
  type ApiResponseDto,
  type SpringPagedModelDto,
} from '@/shared/infrastructure/dto/SpringDtos';
import type { Cinema, Format, SaveCinemaInput, SaveFormatInput } from '../domain/entities/Cinema';
import type {
  CinemaRepositoryPort,
  CinemaSearchParams,
  FormatRepositoryPort,
} from '../domain/ports/CinemaRepositoryPort';

export interface FormatResponseDto {
  id: number;
  name: string;
  price: number;
}

export interface CinemaResponseDto {
  id: string;
  name: string;
  img: string | null;
  address: string;
  secondAddress: string | null;
  city: string;
  latitude: number | null;
  longitude: number | null;
  formats: FormatResponseDto[];
  roomQuantity: number;
  description: string | null;
}

interface CinemaRequestDto {
  name: string;
  img: string | null;
  address: string;
  secondAddress: string | null;
  city: string;
  latitude: number | null;
  longitude: number | null;
  formatIds: number[];
  roomQuantity: number;
  description: string | null;
}

export function mapFormatToDomain(dto: FormatResponseDto): Format {
  return {
    id: dto.id,
    name: dto.name,
    price: Number(dto.price),
  };
}

export function mapCinemaToDomain(dto: CinemaResponseDto): Cinema {
  return {
    id: dto.id,
    name: dto.name,
    img: dto.img ?? null,
    address: dto.address,
    secondAddress: dto.secondAddress ?? null,
    city: dto.city,
    latitude: dto.latitude ?? null,
    longitude: dto.longitude ?? null,
    formats: Array.isArray(dto.formats) ? dto.formats.map(mapFormatToDomain) : [],
    roomQuantity: dto.roomQuantity ?? 0,
    description: dto.description ?? null,
  };
}

function toCinemaRequestDto(input: SaveCinemaInput): CinemaRequestDto {
  return {
    name: input.name.trim(),
    img: input.img?.trim() ? input.img.trim() : null,
    address: input.address.trim(),
    secondAddress: input.secondAddress?.trim() ? input.secondAddress.trim() : null,
    city: input.city.trim(),
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
    formatIds: input.formatIds,
    roomQuantity: input.roomQuantity,
    description: input.description?.trim() ? input.description.trim() : null,
  };
}

export class HttpCinemaRepository implements CinemaRepositoryPort {
  constructor(private readonly http: HttpClientPort) {}

  public async getAll(): Promise<Cinema[]> {
    const res = await this.http.get<CinemaResponseDto[]>('/api/cinemas');
    return res.map(mapCinemaToDomain);
  }

  public async search(params: CinemaSearchParams): Promise<PageResult<Cinema>> {
    const res = await this.http.get<SpringPagedModelDto<CinemaResponseDto>>(
      '/api/cinemas/filtered',
      {
        params: {
          page: params.page ?? 0,
          size: params.size ?? 15,
          city: params.city?.trim() ?? '',
          name: params.name?.trim() ?? '',
        },
      },
    );
    return mapSpringPagedModel(res, mapCinemaToDomain);
  }

  public async getById(id: string): Promise<Cinema> {
    const res = await this.http.get<CinemaResponseDto>(`/api/cinemas/${id}`);
    return mapCinemaToDomain(res);
  }

  public async create(input: SaveCinemaInput): Promise<string> {
    const res = await this.http.post<ApiResponseDto>('/api/cinemas', toCinemaRequestDto(input));
    return res.message;
  }

  public async update(id: string, input: SaveCinemaInput): Promise<string> {
    const res = await this.http.put<ApiResponseDto>(
      `/api/cinemas/${id}`,
      toCinemaRequestDto(input),
    );
    return res.message;
  }

  public async delete(id: string): Promise<string> {
    const res = await this.http.delete<ApiResponseDto>(`/api/cinemas/${id}`);
    return res.message;
  }
}

export class HttpFormatRepository implements FormatRepositoryPort {
  constructor(private readonly http: HttpClientPort) {}

  public async getAll(): Promise<Format[]> {
    const res = await this.http.get<FormatResponseDto[]>('/api/formats');
    return res.map(mapFormatToDomain);
  }

  public async getById(id: number): Promise<Format> {
    const res = await this.http.get<FormatResponseDto>(`/api/formats/${id}`);
    return mapFormatToDomain(res);
  }

  public async create(input: SaveFormatInput): Promise<string> {
    const res = await this.http.post<ApiResponseDto>('/api/formats', {
      name: input.name.trim(),
      price: input.price,
    });
    return res.message;
  }

  public async update(id: number, input: SaveFormatInput): Promise<string> {
    const res = await this.http.put<ApiResponseDto>(`/api/formats/${id}`, {
      name: input.name.trim(),
      price: input.price,
    });
    return res.message;
  }

  public async delete(id: number): Promise<string> {
    const res = await this.http.delete<ApiResponseDto>(`/api/formats/${id}`);
    return res.message;
  }
}
