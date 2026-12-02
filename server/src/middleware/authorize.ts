import { NextFunction, Request, Response } from 'express';
import { forbidden, unauthorized } from '../utils/errors.js';
import { RoleName } from '../utils/jwt.js';
import { PermissionKey } from './auth.js';

export function requireRoles(...allowedRoles: RoleName[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(unauthorized());
    }
    if (!allowedRoles.includes(req.user.rol)) {
      return next(
        forbidden(`Esta acción requiere uno de los siguientes roles: ${allowedRoles.join(', ')}.`)
      );
    }
    next();
  };
}

export function requirePermission(...permissions: PermissionKey[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(unauthorized());
    }
    if (req.user.rol === 'Administrador') {
      return next();
    }
    const hasAll = permissions.every((perm) => Boolean(req.user?.permisos?.[perm]));
    if (!hasAll) {
      return next(
        forbidden(`Tu rol (${req.user.rol}) no tiene permiso para: ${permissions.join(', ')}.`)
      );
    }
    next();
  };
}
