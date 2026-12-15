import { Request, Response } from 'express';
import * as authService from '../services/auth.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { forbidden } from '../utils/errors.js';

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.loginUser(req.body.email, req.body.password);
  res.json({ ok: true, ...result });
});

export const register = asyncHandler(async (req: Request, res: Response) => {
  if (req.body.rol && req.body.rol !== 'Asistente') {
    throw forbidden('El registro público solo permite cuentas con rol Asistente.');
  }
  const result = await authService.registerPublicUser(req.body);
  res.status(201).json({ ok: true, ...result });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.getCurrentUserProfile(req.user!.id);
  res.json({ ok: true, ...result });
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  if ('rol' in req.body || 'rolId' in req.body || 'activo' in req.body) {
    throw forbidden('No está permitido modificar tu propio rol o estado desde el perfil.');
  }
  const user = await authService.updateOwnProfile(req.user!.id, req.body);
  res.json({ ok: true, user });
});

export const changePassword = asyncHandler(async (req: Request, res: Response) => {
  await authService.changeOwnPassword(
    req.user!.id,
    req.body.currentPassword,
    req.body.newPassword
  );
  res.json({ ok: true, message: 'Contraseña actualizada correctamente.' });
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.requestPasswordRecovery(req.body.email);
  res.json({ ok: true, ...result });
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  await authService.resetPasswordWithRecoveryCode(
    req.body.email,
    req.body.code,
    req.body.newPassword
  );
  res.json({ ok: true, message: 'Contraseña restablecida con éxito.' });
});
