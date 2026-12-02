import { Router } from 'express';
import * as instrumentsCtrl from '../controllers/instruments.controller.js';
import { authenticate } from '../middleware/auth.js';
import { requirePermission } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { bandaFilterQuerySchema, uuidParamSchema } from '../validators/common.validator.js';
import {
  instrumentLoanSchema,
  instrumentReturnSchema,
  instrumentSchema,
} from '../validators/instruments.validator.js';

const router = Router();
router.use(authenticate);

router.get('/', validate({ query: bandaFilterQuerySchema }), instrumentsCtrl.getInstruments);
router.get('/loans', instrumentsCtrl.getInstrumentLoans);
router.post(
  '/',
  requirePermission('gestionarInstrumentos'),
  validate({ body: instrumentSchema }),
  instrumentsCtrl.createInstrument
);
router.put(
  '/:id',
  requirePermission('gestionarInstrumentos'),
  validate({ params: uuidParamSchema, body: instrumentSchema }),
  instrumentsCtrl.updateInstrument
);
router.post(
  '/:id/loan',
  requirePermission('gestionarInstrumentos'),
  validate({ params: uuidParamSchema, body: instrumentLoanSchema }),
  instrumentsCtrl.loanInstrument
);
router.post(
  '/:id/return',
  requirePermission('gestionarInstrumentos'),
  validate({ params: uuidParamSchema, body: instrumentReturnSchema }),
  instrumentsCtrl.returnInstrument
);
router.delete(
  '/:id',
  requirePermission('gestionarInstrumentos'),
  validate({ params: uuidParamSchema }),
  instrumentsCtrl.removeInstrument
);

export default router;
