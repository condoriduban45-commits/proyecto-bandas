import { prisma } from '../config/prisma.js';

export async function recordActivity(params: {
  usuarioId?: string | null;
  usuarioNombre: string;
  modulo: string;
  accion: string;
  tipo?: 'info' | 'exito' | 'alerta';
}): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        usuarioId: params.usuarioId ?? null,
        usuario: params.usuarioNombre,
        modulo: params.modulo,
        accion: params.accion,
        tipo: params.tipo ?? 'info',
      },
    });
  } catch (err) {
    console.warn('[audit] No se pudo registrar bitácora:', err);
  }
}
