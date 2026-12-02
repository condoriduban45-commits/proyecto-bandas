import { Router } from 'express';
import * as bandsCtrl from '../controllers/bands.controller.js';
import { authenticate } from '../middleware/auth.js';
import { requirePermission } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import {
  bandInstructorAssignSchema,
  bandSchema,
  sectionSchema,
} from '../validators/bands.validator.js';
import { uuidParamSchema } from '../validators/common.validator.js';

const router = Router();
router.use(authenticate);

router.get('/bands', bandsCtrl.getBands);
router.post('/bands', requirePermission('crearBandas'), validate({ body: bandSchema }), bandsCtrl.createBand);
router.put(
  '/bands/:id',
  requirePermission('crearBandas'),
  validate({ params: uuidParamSchema, body: bandSchema }),
  bandsCtrl.updateBand
);
router.delete(
  '/bands/:id',
  requirePermission('eliminarBandas'),
  validate({ params: uuidParamSchema }),
  bandsCtrl.removeBand
);

router.get('/sections', bandsCtrl.getSections);
router.post(
  '/sections',
  requirePermission('crearBandas'),
  validate({ body: sectionSchema }),
  bandsCtrl.createSection
);

router.get('/instructors', bandsCtrl.getInstructors);
router.get(
  '/bands/:id/instructors',
  validate({ params: uuidParamSchema }),
  bandsCtrl.getBandInstructors
);
router.post(
  '/bands/:id/instructors',
  requirePermission('crearBandas'),
  validate({ params: uuidParamSchema, body: bandInstructorAssignSchema }),
  bandsCtrl.assignBandInstructor
);

export default router;
