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
        fieldErrors[key] = String(value);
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

    const message =
      (typeof data?.message === 'string' && data.message.trim().length > 0
        ? data.message
        : DEFAULT_MESSAGES[status]) ?? 'Ocurrio un error inesperado.';

    return new AppError({
      status,
      title,
      message,
      cause: err,
    });
  }

  if (err instanceof Error) {
    return new AppError({
      status: 500,
      title: 'Error inesperado',
      message: err.message,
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
