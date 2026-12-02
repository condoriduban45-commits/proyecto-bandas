import { Router } from 'express';
import { prisma } from '../config/prisma.js';
import authRoutes from './auth.routes.js';
import bandsRoutes from './bands.routes.js';
import instrumentsRoutes from './instruments.routes.js';
import mediaRoutes from './media.routes.js';
import musicRoutes from './music.routes.js';
import operationsRoutes from './operations.routes.js';
import studentsRoutes from './students.routes.js';
import systemRoutes from './system.routes.js';

const router = Router();

router.get('/health', async (_req, res) => {
  let dbConnected = false;
  let dbError: string | null = null;
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbConnected = true;
  } catch (err) {
    dbError = err instanceof Error ? err.message : 'Error de conexión';
  }

  res.status(dbConnected ? 200 : 503).json({
    ok: dbConnected,
    service: 'marchcore-api',
    database: dbConnected ? 'PostgreSQL (Neon) conectado' : 'Sin conexión',
    ...(dbError ? { dbError } : {}),
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/', bandsRoutes);
router.use('/students', studentsRoutes);
router.use('/instruments', instrumentsRoutes);
router.use('/', operationsRoutes);
router.use('/', musicRoutes);
router.use('/media', mediaRoutes);
router.use('/', systemRoutes);

export default router;
