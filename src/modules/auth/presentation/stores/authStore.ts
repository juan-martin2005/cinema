import { create } from 'zustand';
import type { TokenPair } from '@/shared/domain/ports/TokenStoragePort';
import type { AuthUser } from '../../domain/entities/AuthSession';
import { decodeAccessToken, isUserAdmin } from '../../domain/utils/jwtDecoder';

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  hydrateFromToken: (accessToken: string | null) => void;
  setSessionTokens: (tokens: TokenPair) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isAdmin: false,
  hydrateFromToken: (accessToken) => {
    const user = decodeAccessToken(accessToken);
    set({
      user,
      isAuthenticated: user !== null,
      isAdmin: isUserAdmin(user),
    });
  },
  setSessionTokens: (tokens) => {
    const user = decodeAccessToken(tokens.accessToken);
    set({
      user,
      isAuthenticated: user !== null,
      isAdmin: isUserAdmin(user),
    });
  },
  clearSession: () => {
    set({
      user: null,
      isAuthenticated: false,
      isAdmin: false,
    });
  },
}));
