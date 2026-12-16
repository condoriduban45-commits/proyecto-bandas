import { createApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { ensureUploadDir } from './services/media.service.js';

const app = createApp();
ensureUploadDir();

const server = app.listen(env.PORT, '0.0.0.0', () => {
  console.log(`[MARCHCORE API] Servidor escuchando en http://0.0.0.0:${env.PORT}/api/v1`);
  console.log(
    `[MARCHCORE API] DATABASE_URL configurada: ${env.hasDatabaseUrl ? 'Sí' : 'Pendiente (revisa .env)'}`
  );
});

async function shutdown(signal: string) {
  console.log(`\n[MARCHCORE API] Cerrando servidor (${signal})...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
