import { Router } from 'express';
import * as musicCtrl from '../controllers/music.controller.js';
import { authenticate } from '../middleware/auth.js';
import { requirePermission, requireRoles } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { bandaFilterQuerySchema, uuidParamSchema } from '../validators/common.validator.js';
import {
  choreographySchema,
  compositionSchema,
  libraryItemSchema,
  scoreIoLogSchema,
} from '../validators/music.validator.js';

const router = Router();
router.use(authenticate);

// Biblioteca Musical
router.get('/library', validate({ query: bandaFilterQuerySchema }), musicCtrl.getLibraryItems);
router.post(
  '/library',
  requirePermission('subirBiblioteca'),
  validate({ body: libraryItemSchema }),
  musicCtrl.createLibraryItem
);
router.put(
  '/library/:id',
  requirePermission('subirBiblioteca'),
  validate({ params: uuidParamSchema, body: libraryItemSchema }),
  musicCtrl.updateLibraryItem
);
router.delete(
  '/library/:id',
  requirePermission('subirBiblioteca'),
  validate({ params: uuidParamSchema }),
  musicCtrl.removeLibraryItem
);

// Catálogo instrumental y Composiciones (Partituras)
router.get('/instrument-catalog', musicCtrl.getInstrumentCatalog);
router.get('/compositions', validate({ query: bandaFilterQuerySchema }), musicCtrl.getCompositions);
router.post(
  '/compositions',
  requireRoles('Administrador', 'Instructor'),
  validate({ body: compositionSchema }),
  musicCtrl.createComposition
);
router.put(
  '/compositions/:id',
  requireRoles('Administrador', 'Instructor'),
  validate({ params: uuidParamSchema, body: compositionSchema }),
  musicCtrl.updateComposition
);
router.post(
  '/compositions/:id/duplicate',
  requireRoles('Administrador', 'Instructor'),
  validate({ params: uuidParamSchema }),
  musicCtrl.duplicateComposition
);
router.delete(
  '/compositions/:id',
  requireRoles('Administrador', 'Instructor'),
  validate({ params: uuidParamSchema }),
  musicCtrl.removeComposition
);
router.get(
  '/compositions/:id/io-logs',
  validate({ params: uuidParamSchema }),
  musicCtrl.getCompositionIoLogs
);
router.post(
  '/compositions/:id/io-logs',
  validate({ params: uuidParamSchema, body: scoreIoLogSchema }),
  musicCtrl.addCompositionIoLog
);

// Coreografías y Formaciones
router.get('/choreographies', validate({ query: bandaFilterQuerySchema }), musicCtrl.getChoreographies);
router.post(
  '/choreographies',
  requirePermission('editarCoreografias'),
  validate({ body: choreographySchema }),
  musicCtrl.createChoreography
);
router.put(
  '/choreographies/:id',
  requirePermission('editarCoreografias'),
  validate({ params: uuidParamSchema, body: choreographySchema }),
  musicCtrl.updateChoreography
);
router.post(
  '/choreographies/:id/duplicate',
  requirePermission('editarCoreografias'),
  validate({ params: uuidParamSchema }),
  musicCtrl.duplicateChoreography
);
router.delete(
  '/choreographies/:id',
  requirePermission('editarCoreografias'),
  validate({ params: uuidParamSchema }),
  musicCtrl.removeChoreography
);

export default router;
