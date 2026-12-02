import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import crypto from 'node:crypto';
import { env } from '../config/env.js';
import * as mediaCtrl from '../controllers/media.controller.js';
import { authenticate } from '../middleware/auth.js';
import { requireRoles } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { ensureUploadDir } from '../services/media.service.js';
import { badRequest } from '../utils/errors.js';
import { uuidParamSchema } from '../validators/common.validator.js';

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, ensureUploadDir());
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomUUID()}${ext}`);
  },
});

const allowedMimes = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
  'audio/midi',
  'audio/x-midi',
  'application/pdf',
  'application/xml',
  'text/xml',
]);

const upload = multer({
  storage,
  limits: { fileSize: env.MAX_FILE_SIZE_MB * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (allowedMimes.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(badRequest(`Tipo de archivo no permitido: ${file.mimetype}`));
    }
  },
});

const router = Router();

// Lectura de archivo multimedia por UUID para <img>, <audio> y enlaces PDF
router.get('/:id/file', validate({ params: uuidParamSchema }), mediaCtrl.serveMedia);

router.use(authenticate);
router.get('/', mediaCtrl.listMedia);
router.post('/', upload.single('file'), mediaCtrl.uploadMedia);
router.delete(
  '/:id',
  requireRoles('Administrador', 'Instructor'),
  validate({ params: uuidParamSchema }),
  mediaCtrl.removeMedia
);

export default router;
