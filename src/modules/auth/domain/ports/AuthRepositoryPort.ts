import type { TokenPair } from '@/shared/domain/ports/TokenStoragePort';
import type { LoginCredentials, RegisterInput, VerifyEmailInput } from '../entities/AuthSession';

export interface AuthRepositoryPort {
  login(credentials: LoginCredentials): Promise<TokenPair>;
  register(input: RegisterInput): Promise<string>;
  verifyEmail(input: VerifyEmailInput): Promise<string>;
  resendVerificationCode(email: string): Promise<string>;
  logout(refreshToken: string): Promise<void>;
  exchangeOAuthCode(code: string): Promise<TokenPair>;
  linkOAuthCode(code: string): Promise<TokenPair>;
}
