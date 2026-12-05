import type { AuthUser } from '../entities/AuthSession';

interface RawJwtPayload {
  sub?: unknown;
  name?: unknown;
  lastName?: unknown;
  roles?: unknown;
  verified?: unknown;
  sessionVersion?: unknown;
  exp?: unknown;
}

function decodeBase64UrlToUtf8(segment: string): string {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const base64 = padded + '='.repeat(padLen);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8').decode(bytes);
}

export function decodeAccessToken(token: string | null): AuthUser | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const json = decodeBase64UrlToUtf8(parts[1]);
    const payload = JSON.parse(json) as RawJwtPayload;

    if (typeof payload.sub !== 'string' || !payload.sub) {
      return null;
    }

    const roles = Array.isArray(payload.roles)
      ? payload.roles.filter((r): r is string => typeof r === 'string')
      : [];

    return {
      email: payload.sub,
      name: typeof payload.name === 'string' ? payload.name : '',
      lastName: typeof payload.lastName === 'string' ? payload.lastName : '',
      roles,
      verified: Boolean(payload.verified),
      sessionVersion: typeof payload.sessionVersion === 'number' ? payload.sessionVersion : 0,
      expiresAtEpochSec: typeof payload.exp === 'number' ? payload.exp : 0,
    };
  } catch {
    return null;
  }
}

export function isUserAdmin(user: AuthUser | null): boolean {
  if (!user) return false;
  return user.roles.includes('ADMIN');
}
