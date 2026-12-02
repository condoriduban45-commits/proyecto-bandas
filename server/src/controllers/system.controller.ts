import { RoleCode } from '@prisma/client';
import { Request, Response } from 'express';
import * as systemService from '../services/system.service.js';
import { asyncHandler, getParam } from '../utils/asyncHandler.js';

export const getBootstrap = asyncHandler(async (req: Request, res: Response) => {
  const includeBackups = req.user!.rol === 'Administrador' || Boolean(req.user!.permisos.crearBackups);
  const snapshot = await systemService.buildDatabaseSnapshot(includeBackups);
  if (req.user!.rol !== 'Administrador' && !req.user!.permisos.administrarUsuarios) {
    snapshot.usuarios = [];
  }
  res.json({ ok: true, data: snapshot });
});

export const getUsers = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ ok: true, data: await systemService.listUsers() });
});

export const createUser = asyncHandler(async (req: Request, res: Response) => {
  const user = await systemService.createUserByAdmin(req.body, req.user!);
  res.status(201).json({ ok: true, data: user });
});

export const updateUser = asyncHandler(async (req: Request, res: Response) => {
  const user = await systemService.updateUserByAdmin(getParam(req), req.body, req.user!);
  res.json({ ok: true, data: user });
});

export const removeUser = asyncHandler(async (req: Request, res: Response) => {
  await systemService.deleteUserByAdmin(getParam(req), req.user!);
  res.json({ ok: true });
});

export const getRoles = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ ok: true, data: await systemService.listRoles() });
});

export const updateRole = asyncHandler(async (req: Request, res: Response) => {
  const role = await systemService.updateRolePermissions(
    getParam(req, 'rol') as RoleCode,
    req.body,
    req.user!
  );
  res.json({ ok: true, data: role });
});

export const getConfig = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ ok: true, data: await systemService.getSystemConfig() });
});

export const updateConfig = asyncHandler(async (req: Request, res: Response) => {
  res.json({ ok: true, data: await systemService.updateSystemConfig(req.body, req.user!) });
});

export const getActivityLogs = asyncHandler(async (req: Request, res: Response) => {
  const limit = Number(req.query.limit) || 50;
  res.json({ ok: true, data: await systemService.listActivityLogs(Math.min(limit, 200)) });
});

export const getBackups = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ ok: true, data: await systemService.listBackups() });
});

export const createBackup = asyncHandler(async (req: Request, res: Response) => {
  const backup = await systemService.createBackup(req.body, req.user!);
  res.status(201).json({ ok: true, data: backup });
});

export const removeBackup = asyncHandler(async (req: Request, res: Response) => {
  await systemService.deleteBackup(getParam(req), req.user!);
  res.json({ ok: true });
});

export const restoreBackupById = asyncHandler(async (req: Request, res: Response) => {
  const db = await systemService.restoreBackupById(getParam(req), req.user!);
  res.json({ ok: true, data: db });
});

export const restoreBackupFromJson = asyncHandler(async (req: Request, res: Response) => {
  const db = await systemService.restoreSnapshotObject(
    req.body.snapshot,
    req.body.sourceName,
    req.user!
  );
  res.json({ ok: true, data: db });
});

export const getReportSummary = asyncHandler(async (req: Request, res: Response) => {
  const bandaId = typeof req.query.bandaId === 'string' ? req.query.bandaId : undefined;
  res.json({ ok: true, data: await systemService.getReportSummary(bandaId) });
});

export const getDetailedReport = asyncHandler(async (req: Request, res: Response) => {
  const bandaId = typeof req.query.bandaId === 'string' ? req.query.bandaId : undefined;
  const category = getParam(req, 'category') as Parameters<typeof systemService.getDetailedReport>[0];
  res.json({ ok: true, data: await systemService.getDetailedReport(category, bandaId) });
});
