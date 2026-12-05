import type { PageResult } from '../../domain/models/PageResult';

export interface ApiResponseDto {
  message: string;
  success: boolean;
}

export interface SpringPageMetadata {
  size: number;
  number: number;
  totalElements: number;
  totalPages: number;
}

export interface SpringPagedModelDto<T> {
  content?: T[];
  page?: SpringPageMetadata;
}

export function mapSpringPagedModel<TDto, TDomain>(
  dto: SpringPagedModelDto<TDto>,
  mapper: (item: TDto) => TDomain,
): PageResult<TDomain> {
  const items = Array.isArray(dto.content) ? dto.content.map(mapper) : [];
  const meta = dto.page;
  return {
    items,
    page: meta?.number ?? 0,
    size: meta?.size ?? items.length,
    totalElements: meta?.totalElements ?? items.length,
    totalPages: meta?.totalPages ?? (items.length > 0 ? 1 : 0),
  };
}
