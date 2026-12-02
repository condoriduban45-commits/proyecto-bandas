import { Router } from 'express';
import * as opsCtrl from '../controllers/operations.controller.js';
import { authenticate } from '../middleware/auth.js';
import { requirePermission, requireRoles } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { bandaFilterQuerySchema, uuidParamSchema } from '../validators/common.validator.js';
import {
  attendanceBatchSchema,
  eventSchema,
  rehearsalSchema,
  repertoireSchema,
} from '../validators/operations.validator.js';

const router = Router();
router.use(authenticate);

// Ensayos y Asistencia
router.get('/rehearsals', validate({ query: bandaFilterQuerySchema }), opsCtrl.getRehearsals);
router.post(
  '/rehearsals',
  requirePermission('planificarEnsayos'),
  validate({ body: rehearsalSchema }),
  opsCtrl.createRehearsal
);
router.put(
  '/rehearsals/:id',
  requirePermission('planificarEnsayos'),
  validate({ params: uuidParamSchema, body: rehearsalSchema }),
  opsCtrl.updateRehearsal
);
router.delete(
  '/rehearsals/:id',
  requirePermission('planificarEnsayos'),
  validate({ params: uuidParamSchema }),
  opsCtrl.removeRehearsal
);
router.put(
  '/rehearsals/:id/attendance',
  requirePermission('tomarAsistencia'),
  validate({ params: uuidParamSchema, body: attendanceBatchSchema }),
  opsCtrl.saveAttendance
);

// Eventos y Presentaciones
router.get('/events', validate({ query: bandaFilterQuerySchema }), opsCtrl.getEvents);
router.post(
  '/events',
  requirePermission('gestionarEventos'),
  validate({ body: eventSchema }),
  opsCtrl.createEvent
);
router.put(
  '/events/:id',
  requirePermission('gestionarEventos'),
  validate({ params: uuidParamSchema, body: eventSchema }),
  opsCtrl.updateEvent
);
router.delete(
  '/events/:id',
  requirePermission('gestionarEventos'),
  validate({ params: uuidParamSchema }),
  opsCtrl.removeEvent
);

// Repertorio Musical
router.get('/repertoire', validate({ query: bandaFilterQuerySchema }), opsCtrl.getRepertoire);
router.post(
  '/repertoire',
  requireRoles('Administrador', 'Instructor'),
  validate({ body: repertoireSchema }),
  opsCtrl.createRepertoire
);
router.put(
  '/repertoire/:id',
  requireRoles('Administrador', 'Instructor'),
  validate({ params: uuidParamSchema, body: repertoireSchema }),
  opsCtrl.updateRepertoire
);
router.delete(
  '/repertoire/:id',
  requireRoles('Administrador', 'Instructor'),
  validate({ params: uuidParamSchema }),
  opsCtrl.removeRepertoire
);

export default router;
