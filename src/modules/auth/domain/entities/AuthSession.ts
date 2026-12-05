export interface AuthUser {
  email: string;
  name: string;
  lastName: string;
  roles: string[];
  verified: boolean;
  sessionVersion: number;
  expiresAtEpochSec: number;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  lastName: string;
  email: string;
  password: string;
}

export interface VerifyEmailInput {
  email: string;
  code: string;
}
