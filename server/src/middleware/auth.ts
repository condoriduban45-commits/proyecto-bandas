import { NextFunction, Request, Response } from 'express';
import { prisma } from '../config/prisma.js';
import { forbidden, unauthorized } from '../utils/errors.js';
import { RoleName, verifyAccessToken } from '../utils/jwt.js';

export type PermissionKey =
  | 'crearBandas'
  | 'eliminarBandas'
  | 'gestionarEstudiantes'
  | 'gestionarInstrumentos'
  | 'subirBiblioteca'
  | 'editarCoreografias'
  | 'planificarEnsayos'
  | 'tomarAsistencia'
  | 'gestionarEventos'
  | 'exportarReportes'
  | 'crearBackups'
  | 'restaurarBackups'
  | 'administrarUsuarios';

export interface AuthenticatedUser {
  id: string;
  nombre: string;
  email: string;
  rol: RoleName;
  permisos: Record<string, boolean>;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(unauthorized('Falta el token de autenticación Bearer.'));
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      return next(unauthorized('Token de autenticación vacío.'));
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      return next(unauthorized('Sesión expirada o token inválido. Inicia sesión nuevamente.'));
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: { rol: true },
    });

    if (!user) {
      return next(unauthorized('La cuenta asociada al token ya no existe.'));
    }

    if (!user.activo) {
      return next(forbidden('Esta cuenta está desactivada. Contacta al Administrador.'));
    }

    req.user = {
      id: user.id,
      nombre: user.nombre,
      email: user.email,
      rol: user.rol.codigo as RoleName,
      permisos: (user.rol.permisos as Record<string, boolean>) || {},
    };

    next();
  } catch (err) {
    next(err);
  }
}
