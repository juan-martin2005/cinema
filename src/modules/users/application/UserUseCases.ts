import type { TokenStoragePort } from '@/shared/domain/ports/TokenStoragePort';
import type {
  ChangePasswordInput,
  CreateAdminUserInput,
  UserProfile,
} from '../domain/entities/UserProfile';
import type { UserRepositoryPort } from '../domain/ports/UserRepositoryPort';

export class ChangePasswordUseCase {
  constructor(
    private readonly userRepository: UserRepositoryPort,
    private readonly tokenStorage: TokenStoragePort,
  ) {}

  public async execute(input: ChangePasswordInput): Promise<string> {
    const message = await this.userRepository.changePassword(input);
    // Backend revokes all sessions on password change
    this.tokenStorage.clearTokens();
    return message;
  }
}

export class GetUsersUseCase {
  constructor(private readonly userRepository: UserRepositoryPort) {}

  public async execute(): Promise<UserProfile[]> {
    return this.userRepository.getAllUsers();
  }
}

export class CreateAdminUserUseCase {
  constructor(private readonly userRepository: UserRepositoryPort) {}

  public async execute(input: CreateAdminUserInput): Promise<string> {
    return this.userRepository.createUser({
      name: input.name.trim(),
      lastName: input.lastName.trim(),
      email: input.email.trim(),
      password: input.password,
      roles: input.roles,
    });
  }
}

export class ToggleUserStatusUseCase {
  constructor(private readonly userRepository: UserRepositoryPort) {}

  public async execute(id: string): Promise<string> {
    return this.userRepository.toggleUserStatus(id);
  }
}
