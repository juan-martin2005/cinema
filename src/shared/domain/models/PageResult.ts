export interface PageResult<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export function createEmptyPage<T>(size = 20): PageResult<T> {
  return {
    items: [],
    page: 0,
    size,
    totalElements: 0,
    totalPages: 0,
  };
}
