import type { HttpClientPort } from '@/shared/domain/ports/HttpClientPort';
import type { ApiResponseDto } from '@/shared/infrastructure/dto/SpringDtos';
import type {
  ChangePasswordInput,
  CreateAdminUserInput,
  UserProfile,
} from '../domain/entities/UserProfile';
import type { UserRepositoryPort } from '../domain/ports/UserRepositoryPort';

interface UserResponseDto {
  id: string;
  name: string;
  lastName: string;
  email: string;
  isActive: boolean;
  roles: string[];
  isVerified: boolean;
}

function mapUserToDomain(dto: UserResponseDto): UserProfile {
  return {
    id: dto.id,
    name: dto.name,
    lastName: dto.lastName,
    email: dto.email,
    isActive: Boolean(dto.isActive),
    roles: Array.isArray(dto.roles) ? dto.roles : [],
    isVerified: Boolean(dto.isVerified),
  };
}

export class HttpUserRepository implements UserRepositoryPort {
  constructor(private readonly http: HttpClientPort) {}

  public async getAllUsers(): Promise<UserProfile[]> {
    const res = await this.http.get<UserResponseDto[]>('/api/user');
    return res.map(mapUserToDomain);
  }

  public async getUserById(id: string): Promise<UserProfile> {
    const res = await this.http.get<UserResponseDto>(`/api/user/${id}`);
    return mapUserToDomain(res);
  }

  public async createUser(input: CreateAdminUserInput): Promise<string> {
    const res = await this.http.post<ApiResponseDto>('/api/user', {
      name: input.name,
      lastName: input.lastName,
      email: input.email,
      password: input.password,
      roles: input.roles,
    });
    return res.message;
  }

  public async toggleUserStatus(id: string): Promise<string> {
    const res = await this.http.patch<ApiResponseDto>(`/api/user/${id}/toggle-status`);
    return res.message;
  }

  public async changePassword(input: ChangePasswordInput): Promise<string> {
    const res = await this.http.patch<ApiResponseDto>('/api/user/change-password', {
      currentPassword: input.currentPassword,
      newPassword: input.newPassword,
      confirmNewPassword: input.confirmNewPassword,
    });
    return res.message;
  }
}
