import { describe, expect, it, vi } from 'vitest';
import type { HttpClientPort } from '@/shared/domain/ports/HttpClientPort';
import { HttpCinemaRepository } from './HttpCinemaRepository';

describe('HttpCinemaRepository', () => {
  it('sends empty strings instead of undefined for city and name in search', async () => {
    const getMock = vi.fn().mockResolvedValue({
      content: [],
      page: { size: 12, number: 0, totalElements: 0, totalPages: 0 },
    });
    const http = { get: getMock } as unknown as HttpClientPort;
    const repo = new HttpCinemaRepository(http);

    await repo.search({ page: 0, size: 12 });

    expect(getMock).toHaveBeenCalledWith('/api/cinemas/filtered', {
      params: {
        page: 0,
        size: 12,
        city: '',
        name: '',
      },
    });
  });
});
