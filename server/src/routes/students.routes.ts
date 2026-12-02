import { Router } from 'express';
import * as studentsCtrl from '../controllers/students.controller.js';
import { authenticate } from '../middleware/auth.js';
import { requirePermission } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { bandaFilterQuerySchema, uuidParamSchema } from '../validators/common.validator.js';
import { studentSchema } from '../validators/students.validator.js';

const router = Router();
router.use(authenticate);

router.get('/', validate({ query: bandaFilterQuerySchema }), studentsCtrl.getStudents);
router.post(
  '/',
  requirePermission('gestionarEstudiantes'),
  validate({ body: studentSchema }),
  studentsCtrl.createStudent
);
router.put(
  '/:id',
  requirePermission('gestionarEstudiantes'),
  validate({ params: uuidParamSchema, body: studentSchema }),
  studentsCtrl.updateStudent
);
router.delete(
  '/:id',
  requirePermission('gestionarEstudiantes'),
  validate({ params: uuidParamSchema }),
  studentsCtrl.removeStudent
);

export default router;
