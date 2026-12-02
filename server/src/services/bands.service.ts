import { prisma } from '../config/prisma.js';
import { recordActivity } from '../utils/audit.js';
import { notFound } from '../utils/errors.js';
import { bandStatusFromDb, bandStatusToDb, mapSafeUser, toIsoDateOnly } from '../utils/mappers.js';

function mapBand(b: {
  id: string;
  nombre: string;
  institucion: string;
  logotipo: string;
  ubicacion: string;
  fechaCreacion: Date;
  descripcion: string;
  instructorResponsable: string;
  instructorId: string | null;
  cantidadMeta: number;
  estado: keyof typeof bandStatusFromDb;
  colorDistintivo: string;
}) {
  return {
    id: b.id,
    nombre: b.nombre,
    institucion: b.institucion,
    logotipo: b.logotipo,
    ubicacion: b.ubicacion,
    fechaCreacion: toIsoDateOnly(b.fechaCreacion),
    descripcion: b.descripcion,
    instructorResponsable: b.instructorResponsable,
    instructorId: b.instructorId ?? undefined,
    cantidadMeta: b.cantidadMeta,
    estado: bandStatusFromDb[b.estado],
    colorDistintivo: b.colorDistintivo,
  };
}

export async function listBands() {
  const rows = await prisma.band.findMany({ orderBy: { creadoEn: 'asc' } });
  return rows.map(mapBand);
}

export async function createBand(
  data: {
    nombre: string;
    institucion: string;
    logotipo: string;
    ubicacion: string;
    fechaCreacion: string;
    descripcion: string;
    instructorResponsable: string;
    instructorId?: string | null;
    cantidadMeta: number;
    estado: string;
    colorDistintivo: string;
  },
  actor: { id: string; nombre: string }
) {
  const created = await prisma.band.create({
    data: {
      nombre: data.nombre,
      institucion: data.institucion,
      logotipo: data.logotipo,
      ubicacion: data.ubicacion,
      fechaCreacion: new Date(data.fechaCreacion),
      descripcion: data.descripcion,
      instructorResponsable: data.instructorResponsable,
      instructorId: data.instructorId || null,
      cantidadMeta: data.cantidadMeta,
      estado: bandStatusToDb[data.estado] ?? 'Activa',
      colorDistintivo: data.colorDistintivo,
    },
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Bandas',
    accion: `Registró la banda "${created.nombre}"`,
    tipo: 'exito',
  });

  return mapBand(created);
}

export async function updateBand(
  id: string,
  data: {
    nombre: string;
    institucion: string;
    logotipo: string;
    ubicacion: string;
    fechaCreacion: string;
    descripcion: string;
    instructorResponsable: string;
    instructorId?: string | null;
    cantidadMeta: number;
    estado: string;
    colorDistintivo: string;
  },
  actor: { id: string; nombre: string }
) {
  const existing = await prisma.band.findUnique({ where: { id } });
  if (!existing) throw notFound('Banda no encontrada.');

  const updated = await prisma.band.update({
    where: { id },
    data: {
      nombre: data.nombre,
      institucion: data.institucion,
      logotipo: data.logotipo,
      ubicacion: data.ubicacion,
      fechaCreacion: new Date(data.fechaCreacion),
      descripcion: data.descripcion,
      instructorResponsable: data.instructorResponsable,
      instructorId: data.instructorId || null,
      cantidadMeta: data.cantidadMeta,
      estado: bandStatusToDb[data.estado] ?? 'Activa',
      colorDistintivo: data.colorDistintivo,
    },
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Bandas',
    accion: `Actualizó la banda "${updated.nombre}"`,
    tipo: 'exito',
  });

  return mapBand(updated);
}

export async function deleteBand(id: string, actor: { id: string; nombre: string }) {
  const existing = await prisma.band.findUnique({ where: { id } });
  if (!existing) throw notFound('Banda no encontrada.');

  await prisma.band.delete({ where: { id } });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Bandas',
    accion: `Eliminó la banda "${existing.nombre}"`,
    tipo: 'alerta',
  });
}

export async function listSections() {
  return prisma.section.findMany({ orderBy: { orden: 'asc' } });
}

export async function createSection(
  data: { codigo: string; nombre: string; colorHex: string; orden: number; descripcion?: string },
  actor: { id: string; nombre: string }
) {
  const created = await prisma.section.create({ data });
  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Secciones',
    accion: `Creó sección "${created.nombre}"`,
    tipo: 'exito',
  });
  return created;
}

export async function listInstructors() {
  const rows = await prisma.user.findMany({
    where: {
      activo: true,
      rol: { codigo: { in: ['Administrador', 'Instructor'] } },
    },
    include: { rol: true },
    orderBy: { nombre: 'asc' },
  });
  return rows.map(mapSafeUser);
}

export async function listBandInstructors(bandaId: string) {
  const rows = await prisma.bandInstructor.findMany({
    where: { bandaId },
    include: {
      usuario: { include: { rol: true } },
      seccion: true,
    },
  });
  return rows.map((r) => ({
    id: r.id,
    bandaId: r.bandaId,
    rolBanda: r.rolBanda,
    seccion: r.seccion,
    usuario: mapSafeUser(r.usuario),
  }));
}

export async function assignBandInstructor(
  bandaId: string,
  payload: { usuarioId: string; seccionId?: string | null; rolBanda: string },
  actor: { id: string; nombre: string }
) {
  const created = await prisma.bandInstructor.create({
    data: {
      bandaId,
      usuarioId: payload.usuarioId,
      seccionId: payload.seccionId ?? null,
      rolBanda: payload.rolBanda,
    },
    include: {
      usuario: { include: { rol: true } },
      seccion: true,
    },
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Instructores',
    accion: `Asignó a ${created.usuario.nombre} como ${created.rolBanda}`,
    tipo: 'exito',
  });

  return {
    id: created.id,
    bandaId: created.bandaId,
    rolBanda: created.rolBanda,
    seccion: created.seccion,
    usuario: mapSafeUser(created.usuario),
  };
}
