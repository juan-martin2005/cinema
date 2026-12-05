import type { HttpClientPort } from '@/shared/domain/ports/HttpClientPort';
import type { TokenPair } from '@/shared/domain/ports/TokenStoragePort';
import type { ApiResponseDto } from '@/shared/infrastructure/dto/SpringDtos';
import type { LoginCredentials, RegisterInput, VerifyEmailInput } from '../domain/entities/AuthSession';
import type { AuthRepositoryPort } from '../domain/ports/AuthRepositoryPort';

interface AuthRequestDto {
  email: string;
  password: string;
}

interface AuthResponseDto {
  accessToken: string;
  refreshToken: string;
}

interface UserRegisterDto {
  name: string;
  lastName: string;
  email: string;
  password: string;
}

export class HttpAuthRepository implements AuthRepositoryPort {
  constructor(private readonly http: HttpClientPort) {}

  public async login(credentials: LoginCredentials): Promise<TokenPair> {
    const body: AuthRequestDto = {
      email: credentials.email,
      password: credentials.password,
    };
    const res = await this.http.post<AuthResponseDto>('/api/auth/login', body);
    return {
      accessToken: res.accessToken,
      refreshToken: res.refreshToken,
    };
  }

  public async register(input: RegisterInput): Promise<string> {
    const body: UserRegisterDto = {
      name: input.name,
      lastName: input.lastName,
      email: input.email,
      password: input.password,
    };
    const res = await this.http.post<ApiResponseDto>('/api/auth/register', body);
    return res.message;
  }

  public async verifyEmail(input: VerifyEmailInput): Promise<string> {
    const res = await this.http.post<ApiResponseDto>('/api/email/verify-email', undefined, {
      params: { email: input.email, code: input.code },
    });
    return res.message;
  }

  public async resendVerificationCode(email: string): Promise<string> {
    const res = await this.http.post<ApiResponseDto>('/api/email/resend-code', undefined, {
      params: { email },
    });
    return res.message;
  }

  public async logout(refreshToken: string): Promise<void> {
    await this.http.post<ApiResponseDto>('/api/auth/logout', { refreshToken });
  }

  public async exchangeOAuthCode(code: string): Promise<TokenPair> {
    const res = await this.http.post<AuthResponseDto>('/api/auth/oauth/exchange', { code });
    return {
      accessToken: res.accessToken,
      refreshToken: res.refreshToken,
    };
  }

  public async linkOAuthCode(code: string): Promise<TokenPair> {
    const res = await this.http.post<AuthResponseDto>('/api/auth/oauth/link', { code });
    return {
      accessToken: res.accessToken,
      refreshToken: res.refreshToken,
    };
  }
}
