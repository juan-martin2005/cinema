import { describe, expect, it } from 'vitest';
import { decodeAccessToken, isUserAdmin } from './jwtDecoder';

function makeToken(payloadObj: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const bytes = new TextEncoder().encode(JSON.stringify(payloadObj));
  let binary = '';
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  const payload = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${header}.${payload}.signature`;
}

describe('jwtDecoder', () => {
  it('decodes UTF-8 claims and detects ADMIN role', () => {
    const token = makeToken({
      sub: 'admin@example.test',
      name: 'Juan',
      lastName: 'Peña',
      roles: ['USER', 'ADMIN'],
      verified: true,
      sessionVersion: 2,
      exp: 1900000000,
    });

    const user = decodeAccessToken(token);
    expect(user).not.toBeNull();
    expect(user?.email).toBe('admin@example.test');
    expect(user?.lastName).toBe('Peña');
    expect(user?.verified).toBe(true);
    expect(isUserAdmin(user)).toBe(true);
  });

  it('returns null on malformed tokens', () => {
    expect(decodeAccessToken(null)).toBeNull();
    expect(decodeAccessToken('invalid')).toBeNull();
    expect(decodeAccessToken('a.b.c')).toBeNull();
  });
});
