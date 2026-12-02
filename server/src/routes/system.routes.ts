import { Router } from 'express';
import { z } from 'zod';
import * as sysCtrl from '../controllers/system.controller.js';
import { authenticate } from '../middleware/auth.js';
import { requirePermission, requireRoles } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { bandaFilterQuerySchema, uuidParamSchema } from '../validators/common.validator.js';
import {
  adminCreateUserSchema,
  adminUpdateUserSchema,
  backupCreateSchema,
  backupRestorePayloadSchema,
  reportCategoryParamSchema,
  rolePermissionPatchSchema,
  systemConfigPatchSchema,
} from '../validators/system.validator.js';

const router = Router();
router.use(authenticate);

router.get('/bootstrap', sysCtrl.getBootstrap);

// Administración de Usuarios
router.get('/users', requirePermission('administrarUsuarios'), sysCtrl.getUsers);
router.post(
  '/users',
  requirePermission('administrarUsuarios'),
  validate({ body: adminCreateUserSchema }),
  sysCtrl.createUser
);
router.put(
  '/users/:id',
  requirePermission('administrarUsuarios'),
  validate({ params: uuidParamSchema, body: adminUpdateUserSchema }),
  sysCtrl.updateUser
);
router.delete(
  '/users/:id',
  requirePermission('administrarUsuarios'),
  validate({ params: uuidParamSchema }),
  sysCtrl.removeUser
);

// Roles y Permisos
router.get('/roles', sysCtrl.getRoles);
router.patch(
  '/roles/:rol',
  requireRoles('Administrador'),
  validate({
    params: z.object({ rol: z.enum(['Administrador', 'Instructor', 'Asistente']) }),
    body: rolePermissionPatchSchema,
  }),
  sysCtrl.updateRole
);

// Configuración del Sistema
router.get('/config', sysCtrl.getConfig);
router.patch(
  '/config',
  requireRoles('Administrador'),
  validate({ body: systemConfigPatchSchema }),
  sysCtrl.updateConfig
);

// Bitácora y Reportes
router.get('/activity-logs', sysCtrl.getActivityLogs);
router.get(
  '/reports/summary',
  requirePermission('exportarReportes'),
  validate({ query: bandaFilterQuerySchema }),
  sysCtrl.getReportSummary
);
router.get(
  '/reports/:category',
  requirePermission('exportarReportes'),
  validate({ params: reportCategoryParamSchema, query: bandaFilterQuerySchema }),
  sysCtrl.getDetailedReport
);

// Backups
router.get('/backups', requirePermission('crearBackups'), sysCtrl.getBackups);
router.post(
  '/backups',
  requirePermission('crearBackups'),
  validate({ body: backupCreateSchema }),
  sysCtrl.createBackup
);
router.post(
  '/backups/restore',
  requirePermission('restaurarBackups'),
  validate({ body: backupRestorePayloadSchema }),
  sysCtrl.restoreBackupFromJson
);
router.post(
  '/backups/:id/restore',
  requirePermission('restaurarBackups'),
  validate({ params: uuidParamSchema }),
  sysCtrl.restoreBackupById
);
router.delete(
  '/backups/:id',
  requireRoles('Administrador'),
  validate({ params: uuidParamSchema }),
  sysCtrl.removeBackup
);

export default router;
