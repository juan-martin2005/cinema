import type { TokenPair } from '@/shared/domain/ports/TokenStoragePort';

const pendingExchanges = new Map<string, Promise<TokenPair>>();

export function runOAuthSingleFlight(
  key: string,
  factory: () => Promise<TokenPair>,
): Promise<TokenPair> {
  const existing = pendingExchanges.get(key);
  if (existing) {
    return existing;
  }

  const created = factory().finally(() => {
    pendingExchanges.delete(key);
  });
  pendingExchanges.set(key, created);
  return created;
}

export function resetOAuthExchangeCache(): void {
  pendingExchanges.clear();
}
