import type {
  ChangePasswordInput,
  CreateAdminUserInput,
  UserProfile,
} from '../entities/UserProfile';

export interface UserRepositoryPort {
  getAllUsers(): Promise<UserProfile[]>;
  getUserById(id: string): Promise<UserProfile>;
  createUser(input: CreateAdminUserInput): Promise<string>;
  toggleUserStatus(id: string): Promise<string>;
  changePassword(input: ChangePasswordInput): Promise<string>;
}
