import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import { normalizeHttpError, translateBackendMessage } from './errorNormalizer';

describe('errorNormalizer', () => {
  it('translates common backend English error messages to natural Spanish', () => {
    expect(translateBackendMessage('Invalid email or password')).toBe(
      'Correo electronico o contrasena incorrectos.',
    );
    expect(translateBackendMessage('Invalid or expired code')).toBe(
      'El codigo de acceso es invalido o ya expiro.',
    );
    expect(translateBackendMessage('Seat(s) [A1, A2] are already booked for this showtime')).toBe(
      'Las butacas [A1, A2] ya fueron ocupadas para esta funcion.',
    );
    expect(translateBackendMessage('Mensaje personalizado del servidor')).toBe(
      'Mensaje personalizado del servidor',
    );
  });

  it('normalizes AxiosError payloads with translated message', () => {
    const err = new AxiosError(
      'Unauthorized',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 401,
        statusText: 'Unauthorized',
        headers: new AxiosHeaders(),
        config: { headers: new AxiosHeaders() },
        data: { error: 'Unauthorized', message: 'Invalid email or password', status: 401 },
      },
    );

    const appErr = normalizeHttpError(err);
    expect(appErr.status).toBe(401);
    expect(appErr.message).toBe('Correo electronico o contrasena incorrectos.');
  });
});
