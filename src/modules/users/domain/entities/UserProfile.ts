export interface UserProfile {
  id: string;
  name: string;
  lastName: string;
  email: string;
  isActive: boolean;
  roles: string[];
  isVerified: boolean;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

export interface CreateAdminUserInput {
  name: string;
  lastName: string;
  email: string;
  password: string;
  roles: string[];
}
