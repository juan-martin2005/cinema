import axios, {
  type AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';
import type { HttpClientPort, HttpRequestOptions } from '../../domain/ports/HttpClientPort';
import type { TokenPair, TokenStoragePort } from '../../domain/ports/TokenStoragePort';
import { normalizeHttpError } from './errorNormalizer';

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

function isPublicAuthUrl(url: string): boolean {
  return (
    url.includes('/api/auth/login') ||
    url.includes('/api/auth/register') ||
    url.includes('/api/auth/refreshToken') ||
    url.includes('/api/auth/oauth/exchange')
  );
}

export class AxiosHttpClient implements HttpClientPort {
  private readonly client: AxiosInstance;
  private readonly baseUrl: string;
  private readonly tokenStorage: TokenStoragePort;
  private readonly onTokensRefreshed?: (tokens: TokenPair) => void;
  private readonly onSessionExpired?: () => void;
  private refreshPromise: Promise<TokenPair> | null = null;

  constructor(params: {
    baseUrl: string;
    tokenStorage: TokenStoragePort;
    onTokensRefreshed?: (tokens: TokenPair) => void;
    onSessionExpired?: () => void;
  }) {
    this.baseUrl = params.baseUrl;
    this.tokenStorage = params.tokenStorage;
    this.onTokensRefreshed = params.onTokensRefreshed;
    this.onSessionExpired = params.onSessionExpired;

    this.client = axios.create({
      baseURL: params.baseUrl,
      timeout: 20000,
    });

    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    this.client.interceptors.request.use((config) => {
      const url = config.url ?? '';
      if (!isPublicAuthUrl(url)) {
        const accessToken = this.tokenStorage.getAccessToken();
        if (accessToken) {
          config.headers.Authorization = `Bearer ${accessToken}`;
        }
      }
      return config;
    });

    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const original = error.config as RetryableConfig | undefined;
        const status = error.response?.status;
        const url = original?.url ?? '';

        const isAuthEndpoint = isPublicAuthUrl(url);

        if (status === 401 && original && !original._retry && !isAuthEndpoint) {
          const refreshToken = this.tokenStorage.getRefreshToken();
          if (!refreshToken) {
            return Promise.reject(normalizeHttpError(error));
          }

          original._retry = true;
          try {
            const nextTokens = await this.performSingleRefresh(refreshToken);
            original.headers.Authorization = `Bearer ${nextTokens.accessToken}`;
            return await this.client.request(original);
          } catch (refreshErr) {
            this.tokenStorage.clearTokens();
            this.onSessionExpired?.();
            return Promise.reject(normalizeHttpError(refreshErr));
          }
        }

        return Promise.reject(normalizeHttpError(error));
      },
    );
  }

  private async performSingleRefresh(refreshToken: string): Promise<TokenPair> {
    if (!this.refreshPromise) {
      this.refreshPromise = axios
        .post<TokenPair>(`${this.baseUrl}/api/auth/refreshToken`, { refreshToken })
        .then((res) => {
          const pair: TokenPair = {
            accessToken: res.data.accessToken,
            refreshToken: res.data.refreshToken,
          };
          this.tokenStorage.saveTokens(pair);
          this.onTokensRefreshed?.(pair);
          return pair;
        })
        .finally(() => {
          this.refreshPromise = null;
        });
    }
    return this.refreshPromise;
  }

  public async get<T>(url: string, options?: HttpRequestOptions): Promise<T> {
    const res = await this.client.get<T>(url, {
      params: options?.params,
      headers: options?.headers,
      signal: options?.signal,
    });
    return res.data;
  }

  public async post<T>(url: string, body?: unknown, options?: HttpRequestOptions): Promise<T> {
    const res = await this.client.post<T>(url, body, {
      params: options?.params,
      headers: options?.headers,
      signal: options?.signal,
    });
    return res.data;
  }

  public async put<T>(url: string, body?: unknown, options?: HttpRequestOptions): Promise<T> {
    const res = await this.client.put<T>(url, body, {
      params: options?.params,
      headers: options?.headers,
      signal: options?.signal,
    });
    return res.data;
  }

  public async patch<T>(url: string, body?: unknown, options?: HttpRequestOptions): Promise<T> {
    const res = await this.client.patch<T>(url, body, {
      params: options?.params,
      headers: options?.headers,
      signal: options?.signal,
    });
    return res.data;
  }

  public async delete<T>(url: string, options?: HttpRequestOptions): Promise<T> {
    const res = await this.client.delete<T>(url, {
      params: options?.params,
      headers: options?.headers,
      signal: options?.signal,
    });
    return res.data;
  }
}
