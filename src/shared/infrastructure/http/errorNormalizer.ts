import axios from 'axios';
import { AppError } from '../../domain/errors/AppError';

interface SpringErrorPayload {
  error?: string;
  message?: string | Record<string, string>;
  status?: number;
}

const DEFAULT_MESSAGES: Record<number, string> = {
  400: 'Revisa los datos ingresados e intentalo nuevamente.',
  401: 'Tu sesion expiro o las credenciales son invalidas.',
  403: 'No tienes permisos para realizar esta accion.',
  404: 'No encontramos el recurso solicitado.',
  409: 'La operacion entra en conflicto con el estado actual.',
  429: 'Demasiados intentos en poco tiempo. Espera unos minutos antes de reintentar.',
  502: 'No fue posible comunicarse con la pasarela de pago.',
  503: 'El servicio de pagos no esta configurado o disponible en este momento.',
};

const EXACT_TRANSLATIONS: Record<string, string> = {
  'Invalid email or password': 'Correo electronico o contrasena incorrectos.',
  'Invalid or expired code': 'El codigo de acceso es invalido o ya expiro.',
  'The verification code has expired.': 'El codigo de verificacion ha expirado. Solicita uno nuevo.',
  'The verification code is invalid.': 'El codigo de verificacion es incorrecto.',
  'No verification code found for this email.': 'No existe un codigo pendiente para este correo.',
  'Account disabled': 'Tu cuenta esta desactivada o pendiente de verificacion.',
  'New password cannot be the same as current password':
    'La nueva contrasena no puede ser igual a la actual.',
  'Bookings require at least 35 minutes before showtime':
    'Las reservas deben realizarse al menos 35 minutos antes del inicio de la funcion.',
  'Maximum number of active pending bookings reached for this showtime':
    'Alcanzaste el maximo de reservas pendientes activas para esta funcion.',
  'Sign in to your existing account and link this provider':
    'Inicia sesion en tu cuenta existente para vincular este proveedor.',
  'OAuth2 sign-in rejected': 'El inicio de sesion con el proveedor externo fue rechazado.',
};

export function translateBackendMessage(raw: string): string {
  const trimmed = raw.trim();
  const direct = EXACT_TRANSLATIONS[trimmed];
  if (direct) {
    return direct;
  }

  const seatsMatch = /^Seat\(s\)\s+(.+)\s+are already booked for this showtime$/i.exec(trimmed);
  if (seatsMatch) {
    return `Las butacas ${seatsMatch[1]} ya fueron ocupadas para esta funcion.`;
  }

  return trimmed;
}

export function normalizeHttpError(err: unknown): AppError {
  if (err instanceof AppError) {
    return err;
  }

  if (axios.isAxiosError(err)) {
    if (!err.response) {
      return new AppError({
        status: 0,
        title: 'Sin conexion con el servidor',
        message: 'No pudimos conectar con la API de Cinema. Verifica que el servidor este activo.',
        cause: err,
      });
    }

    const status = err.response.status;
    const data = err.response.data as SpringErrorPayload | undefined;
    const title = data?.error || 'Error en la solicitud';

    if (data?.message && typeof data.message === 'object') {
      const fieldErrors: Record<string, string> = {};
      for (const [key, value] of Object.entries(data.message)) {
        fieldErrors[key] = translateBackendMessage(String(value));
      }
      const firstMsg = Object.values(fieldErrors)[0] ?? DEFAULT_MESSAGES[400];
      return new AppError({
        status,
        title,
        message: firstMsg,
        fieldErrors,
        cause: err,
      });
    }

    const rawMessage =
      (typeof data?.message === 'string' && data.message.trim().length > 0
        ? data.message
        : DEFAULT_MESSAGES[status]) ?? 'Ocurrio un error inesperado.';

    return new AppError({
      status,
      title,
      message: translateBackendMessage(rawMessage),
      cause: err,
    });
  }

  if (err instanceof Error) {
    return new AppError({
      status: 500,
      title: 'Error inesperado',
      message: translateBackendMessage(err.message),
      cause: err,
    });
  }

  return new AppError({
    status: 500,
    title: 'Error inesperado',
    message: 'Ocurrio un error inesperado.',
    cause: err,
  });
}
