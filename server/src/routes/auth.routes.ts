import { Router } from 'express';
import * as authCtrl from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from '../validators/auth.validator.js';

const router = Router();

router.post('/login', validate({ body: loginSchema }), authCtrl.login);
router.post('/register', validate({ body: registerSchema }), authCtrl.register);
router.post('/forgot-password', validate({ body: forgotPasswordSchema }), authCtrl.forgotPassword);
router.post('/reset-password', validate({ body: resetPasswordSchema }), authCtrl.resetPassword);
router.get('/me', authenticate, authCtrl.me);
router.patch('/profile', authenticate, validate({ body: updateProfileSchema }), authCtrl.updateProfile);
router.post(
  '/change-password',
  authenticate,
  validate({ body: changePasswordSchema }),
  authCtrl.changePassword
);

export default router;
