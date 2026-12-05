import type { TokenPair, TokenStoragePort } from '@/shared/domain/ports/TokenStoragePort';
import type { LoginCredentials, RegisterInput, VerifyEmailInput } from '../domain/entities/AuthSession';
import type { AuthRepositoryPort } from '../domain/ports/AuthRepositoryPort';

export class LoginUseCase {
  constructor(
    private readonly authRepository: AuthRepositoryPort,
    private readonly tokenStorage: TokenStoragePort,
  ) {}

  public async execute(credentials: LoginCredentials): Promise<TokenPair> {
    const tokens = await this.authRepository.login({
      email: credentials.email.trim(),
      password: credentials.password,
    });
    this.tokenStorage.saveTokens(tokens);
    return tokens;
  }
}

export class RegisterUseCase {
  constructor(private readonly authRepository: AuthRepositoryPort) {}

  public async execute(input: RegisterInput): Promise<string> {
    return this.authRepository.register({
      name: input.name.trim(),
      lastName: input.lastName.trim(),
      email: input.email.trim(),
      password: input.password,
    });
  }
}

export class VerifyEmailUseCase {
  constructor(private readonly authRepository: AuthRepositoryPort) {}

  public async execute(input: VerifyEmailInput): Promise<string> {
    return this.authRepository.verifyEmail({
      email: input.email.trim(),
      code: input.code.trim(),
    });
  }
}

export class ResendCodeUseCase {
  constructor(private readonly authRepository: AuthRepositoryPort) {}

  public async execute(email: string): Promise<string> {
    return this.authRepository.resendVerificationCode(email.trim());
  }
}

export class LogoutUseCase {
  constructor(
    private readonly authRepository: AuthRepositoryPort,
    private readonly tokenStorage: TokenStoragePort,
  ) {}

  public async execute(): Promise<void> {
    const refreshToken = this.tokenStorage.getRefreshToken();
    try {
      if (refreshToken) {
        await this.authRepository.logout(refreshToken);
      }
    } finally {
      this.tokenStorage.clearTokens();
    }
  }
}

export class ExchangeOAuthCodeUseCase {
  constructor(
    private readonly authRepository: AuthRepositoryPort,
    private readonly tokenStorage: TokenStoragePort,
  ) {}

  public async execute(code: string): Promise<TokenPair> {
    const tokens = await this.authRepository.exchangeOAuthCode(code.trim());
    this.tokenStorage.saveTokens(tokens);
    return tokens;
  }
}

export class LinkOAuthCodeUseCase {
  constructor(
    private readonly authRepository: AuthRepositoryPort,
    private readonly tokenStorage: TokenStoragePort,
  ) {}

  public async execute(code: string): Promise<TokenPair> {
    const tokens = await this.authRepository.linkOAuthCode(code.trim());
    this.tokenStorage.saveTokens(tokens);
    return tokens;
  }
}
