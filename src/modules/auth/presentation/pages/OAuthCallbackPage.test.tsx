import { render, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { container } from '@/app/di/container';
import { useToastStore } from '@/shared/presentation/stores/toastStore';
import { useAuthStore } from '../stores/authStore';
import { resetOAuthExchangeCache } from '../utils/oauthSingleFlight';
import { OAuthCallbackPage } from './OAuthCallbackPage';

function makeAccessToken(email: string): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadObj = {
    sub: email,
    name: 'Maria',
    lastName: 'Lopez',
    roles: ['USER'],
    verified: true,
    sessionVersion: 1,
    exp: 1900000000,
  };
  const payload = btoa(JSON.stringify(payloadObj))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `${header}.${payload}.sig`;
}

describe('OAuthCallbackPage', () => {
  beforeEach(() => {
    resetOAuthExchangeCache();
    useAuthStore.getState().clearSession();
    useToastStore.setState({ toasts: [] });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exchanges the OAuth2 code only once under StrictMode and signs the user in', async () => {
    const tokenPair = {
      accessToken: makeAccessToken('maria@example.test'),
      refreshToken: 'refresh-123',
    };
    const exchangeSpy = vi
      .spyOn(container.auth.exchangeOAuth, 'execute')
      .mockResolvedValue(tokenPair);

    render(
      <StrictMode>
        <MemoryRouter initialEntries={['/auth/callback?code=oauth-code-123']}>
          <Routes>
            <Route path="/auth/callback" element={<OAuthCallbackPage />} />
            <Route path="/" element={<div>Cartelera Principal</div>} />
          </Routes>
        </MemoryRouter>
      </StrictMode>,
    );

    await waitFor(() => {
      expect(screen.getByText('Cartelera Principal')).toBeInTheDocument();
    });

    expect(exchangeSpy).toHaveBeenCalledTimes(1);
    expect(exchangeSpy).toHaveBeenCalledWith('oauth-code-123');
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().user?.email).toBe('maria@example.test');
  });
});
