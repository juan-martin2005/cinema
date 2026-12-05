export interface AppErrorParams {
  status: number;
  title: string;
  message: string;
  fieldErrors?: Record<string, string>;
  cause?: unknown;
}

export class AppError extends Error {
  public readonly status: number;
  public readonly title: string;
  public readonly fieldErrors?: Record<string, string>;

  constructor({ status, title, message, fieldErrors, cause }: AppErrorParams) {
    super(message, { cause });
    this.name = 'AppError';
    this.status = status;
    this.title = title;
    this.fieldErrors = fieldErrors;
  }

  public isUnauthorized(): boolean {
    return this.status === 401;
  }

  public isForbidden(): boolean {
    return this.status === 403;
  }

  public isConflict(): boolean {
    return this.status === 409;
  }

  public isRateLimited(): boolean {
    return this.status === 429;
  }

  public isServiceUnavailable(): boolean {
    return this.status === 502 || this.status === 503;
  }
}
