export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface TokenStoragePort {
  getAccessToken(): string | null;
  getRefreshToken(): string | null;
  saveTokens(tokens: TokenPair): void;
  clearTokens(): void;
}
