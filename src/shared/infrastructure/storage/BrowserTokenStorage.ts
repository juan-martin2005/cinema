import type { TokenPair, TokenStoragePort } from '../../domain/ports/TokenStoragePort';

const ACCESS_KEY = 'cinema_access_token';
const REFRESH_KEY = 'cinema_refresh_token';

export class BrowserTokenStorage implements TokenStoragePort {
  public getAccessToken(): string | null {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem(ACCESS_KEY);
    } catch {
      return null;
    }
  }

  public getRefreshToken(): string | null {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem(REFRESH_KEY);
    } catch {
      return null;
    }
  }

  public saveTokens(tokens: TokenPair): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(ACCESS_KEY, tokens.accessToken);
      window.localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
    } catch {
      // Storage unavailable
    }
  }

  public clearTokens(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(ACCESS_KEY);
      window.localStorage.removeItem(REFRESH_KEY);
    } catch {
      // Storage unavailable
    }
  }
}
