import { prisma } from '../config/prisma.js';
import { recordActivity } from '../utils/audit.js';
import { conflict, notFound } from '../utils/errors.js';
import { toIsoDateOnly } from '../utils/mappers.js';

function mapStudent(s: {
  id: string;
  bandaId: string;
  seccionId: string | null;
  numeroIntegrante: string;
  nombreCompleto: string;
  fotografiaUrl: string;
  edad: number;
  curso: string;
  instrumento: string;
  seccion: string;
  fechaIngreso: Date;
  observaciones: string;
  estado: 'Activo' | 'Inactivo';
}) {
  return {
    id: s.id,
    bandaId: s.bandaId,
    seccionId: s.seccionId ?? undefined,
    numeroIntegrante: s.numeroIntegrante,
    nombreCompleto: s.nombreCompleto,
    fotografia: s.fotografiaUrl,
    edad: s.edad,
    curso: s.curso,
    instrumento: s.instrumento,
    seccion: s.seccion,
    fechaIngreso: toIsoDateOnly(s.fechaIngreso),
    observaciones: s.observaciones,
    estado: s.estado,
  };
}

async function resolveSectionId(seccionNombre: string, explicitId?: string | null) {
  if (explicitId) return explicitId;
  const found = await prisma.section.findUnique({ where: { nombre: seccionNombre } });
  return found?.id ?? null;
}

export async function listStudents(bandaId?: string) {
  const rows = await prisma.student.findMany({
    where: bandaId ? { bandaId } : undefined,
    orderBy: [{ creadoEn: 'desc' }],
  });
  return rows.map(mapStudent);
}

export async function createStudent(
  data: {
    bandaId: string;
    seccionId?: string | null;
    numeroIntegrante: string;
    nombreCompleto: string;
    fotografia: string;
    edad: number;
    curso: string;
    instrumento: string;
    seccion: string;
    fechaIngreso: string;
    observaciones: string;
    estado: 'Activo' | 'Inactivo';
  },
  actor: { id: string; nombre: string }
) {
  const dup = await prisma.student.findFirst({
    where: { bandaId: data.bandaId, numeroIntegrante: data.numeroIntegrante },
  });
  if (dup) {
    throw conflict(
      `Ya existe un estudiante registrado con el código "${data.numeroIntegrante}" en esta banda.`
    );
  }
  const seccionId = await resolveSectionId(data.seccion, data.seccionId);
  const created = await prisma.student.create({
    data: {
      bandaId: data.bandaId,
      seccionId,
      numeroIntegrante: data.numeroIntegrante,
      nombreCompleto: data.nombreCompleto,
      fotografiaUrl: data.fotografia,
      edad: data.edad,
      curso: data.curso,
      instrumento: data.instrumento,
      seccion: data.seccion,
      fechaIngreso: new Date(data.fechaIngreso),
      observaciones: data.observaciones,
      estado: data.estado,
    },
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Estudiantes',
    accion: `Registró al integrante ${created.numeroIntegrante} — ${created.nombreCompleto}`,
    tipo: 'exito',
  });

  return mapStudent(created);
}

export async function updateStudent(
  id: string,
  data: {
    bandaId: string;
    seccionId?: string | null;
    numeroIntegrante: string;
    nombreCompleto: string;
    fotografia: string;
    edad: number;
    curso: string;
    instrumento: string;
    seccion: string;
    fechaIngreso: string;
    observaciones: string;
    estado: 'Activo' | 'Inactivo';
  },
  actor: { id: string; nombre: string }
) {
  const existing = await prisma.student.findUnique({ where: { id } });
  if (!existing) throw notFound('Estudiante no encontrado.');

  const dup = await prisma.student.findFirst({
    where: {
      bandaId: data.bandaId,
      numeroIntegrante: data.numeroIntegrante,
      NOT: { id },
    },
  });
  if (dup) {
    throw conflict(
      `Ya existe otro estudiante con el código "${data.numeroIntegrante}" en esta banda.`
    );
  }

  const seccionId = await resolveSectionId(data.seccion, data.seccionId);
  const updated = await prisma.student.update({
    where: { id },
    data: {
      bandaId: data.bandaId,
      seccionId,
      numeroIntegrante: data.numeroIntegrante,
      nombreCompleto: data.nombreCompleto,
      fotografiaUrl: data.fotografia,
      edad: data.edad,
      curso: data.curso,
      instrumento: data.instrumento,
      seccion: data.seccion,
      fechaIngreso: new Date(data.fechaIngreso),
      observaciones: data.observaciones,
      estado: data.estado,
    },
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Estudiantes',
    accion: `Editó al integrante ${updated.numeroIntegrante} — ${updated.nombreCompleto}`,
    tipo: 'exito',
  });

  return mapStudent(updated);
}

export async function deleteStudent(id: string, actor: { id: string; nombre: string }) {
  const existing = await prisma.student.findUnique({ where: { id } });
  if (!existing) throw notFound('Estudiante no encontrado.');

  await prisma.student.delete({ where: { id } });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Estudiantes',
    accion: `Eliminó registro del estudiante ${existing.nombreCompleto}`,
    tipo: 'alerta',
  });
}
