import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { AppError } from '../utils/errors.js';
import { env } from '../config/env.js';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      ok: false,
      error: err.message,
      code: err.code,
      ...(err.details !== undefined ? { details: err.details } : {}),
    });
  }

  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    return res.status(400).json({
      ok: false,
      error: firstIssue
        ? `Datos inválidos (${firstIssue.path.join('.') || 'campo'}): ${firstIssue.message}`
        : 'Error de validación en los datos enviados.',
      code: 'VALIDATION_ERROR',
      details: err.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      })),
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return res.status(409).json({
        ok: false,
        error: 'Ya existe un registro con ese identificador o valor único.',
        code: 'UNIQUE_CONSTRAINT',
      });
    }
    if (err.code === 'P2003') {
      return res.status(400).json({
        ok: false,
        error: 'Referencia inválida a otro registro relacionado (clave foránea).',
        code: 'FOREIGN_KEY_CONSTRAINT',
      });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({
        ok: false,
        error: 'El registro solicitado no existe.',
        code: 'NOT_FOUND',
      });
    }
  }

  if (err instanceof Prisma.PrismaClientInitializationError) {
    return res.status(503).json({
      ok: false,
      error: 'No se pudo conectar con la base de datos PostgreSQL. Verifica DATABASE_URL.',
      code: 'DB_UNAVAILABLE',
    });
  }

  console.error('[Error no controlado]', err);
  return res.status(500).json({
    ok: false,
    error: env.NODE_ENV === 'development' && err instanceof Error ? err.message : 'Error interno del servidor.',
    code: 'INTERNAL_ERROR',
  });
}
