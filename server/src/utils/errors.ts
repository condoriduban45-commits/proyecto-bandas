export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(message: string, statusCode = 500, code = 'INTERNAL_ERROR', details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export const badRequest = (message: string, details?: unknown) =>
  new AppError(message, 400, 'BAD_REQUEST', details);

export const unauthorized = (message = 'No autenticado. Inicia sesión para continuar.') =>
  new AppError(message, 401, 'UNAUTHORIZED');

export const forbidden = (message = 'No tienes permisos suficientes para realizar esta acción.') =>
  new AppError(message, 403, 'FORBIDDEN');

export const notFound = (message = 'Recurso no encontrado.') =>
  new AppError(message, 404, 'NOT_FOUND');

export const conflict = (message: string) =>
  new AppError(message, 409, 'CONFLICT');
