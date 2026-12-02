import fs from 'node:fs';
import path from 'node:path';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { recordActivity } from '../utils/audit.js';
import { badRequest, notFound } from '../utils/errors.js';

export function ensureUploadDir(): string {
  if (!fs.existsSync(env.uploadAbsoluteDir)) {
    fs.mkdirSync(env.uploadAbsoluteDir, { recursive: true });
  }
  return env.uploadAbsoluteDir;
}

export async function saveMediaRecord(
  file: Express.Multer.File | undefined,
  categoria: string,
  actor: { id: string; nombre: string }
) {
  if (!file) {
    throw badRequest('No se recibió ningún archivo en la solicitud.');
  }

  const created = await prisma.mediaFile.create({
    data: {
      nombreOriginal: file.originalname,
      nombreArchivo: file.filename,
      mimeType: file.mimetype,
      tamanoBytes: file.size,
      categoria,
      rutaRelativa: file.filename,
      subidoPorId: actor.id,
    },
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Archivos',
    accion: `Subió archivo "${created.nombreOriginal}" (${categoria})`,
    tipo: 'exito',
  });

  return {
    ...created,
    url: `/api/v1/media/${created.id}/file`,
  };
}

export async function listMediaFiles() {
  const rows = await prisma.mediaFile.findMany({ orderBy: { creadoEn: 'desc' } });
  return rows.map((m) => ({
    ...m,
    url: `/api/v1/media/${m.id}/file`,
  }));
}

export async function getMediaFilePath(id: string) {
  const media = await prisma.mediaFile.findUnique({ where: { id } });
  if (!media) throw notFound('Archivo no encontrado.');

  const fullPath = path.join(ensureUploadDir(), media.rutaRelativa);
  if (!fs.existsSync(fullPath)) {
    throw notFound('El archivo físico no se encuentra en el servidor.');
  }
  return { media, fullPath };
}

export async function deleteMediaFile(id: string, actor: { id: string; nombre: string }) {
  const media = await prisma.mediaFile.findUnique({ where: { id } });
  if (!media) throw notFound('Archivo no encontrado.');

  const fullPath = path.join(ensureUploadDir(), media.rutaRelativa);
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }

  await prisma.mediaFile.delete({ where: { id } });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Archivos',
    accion: `Eliminó archivo "${media.nombreOriginal}"`,
    tipo: 'alerta',
  });
}
