import { prisma } from '../config/prisma.js';
import { recordActivity } from '../utils/audit.js';
import { notFound } from '../utils/errors.js';
import { eventStatusFromDb, eventStatusToDb, toIsoDateOnly } from '../utils/mappers.js';

function mapRehearsal(r: {
  id: string;
  bandaId: string;
  fecha: Date;
  horaInicio: string;
  horaFin: string;
  lugar: string;
  seccion: string;
  objetivo: string;
  actividades: unknown;
  observaciones: string;
  asistencias: Array<{ estudianteId: string; estado: string; nota: string }>;
}) {
  return {
    id: r.id,
    bandaId: r.bandaId,
    fecha: toIsoDateOnly(r.fecha),
    horaInicio: r.horaInicio,
    horaFin: r.horaFin,
    lugar: r.lugar,
    seccion: r.seccion,
    objetivo: r.objetivo,
    actividades: Array.isArray(r.actividades) ? r.actividades : [],
    observaciones: r.observaciones,
    asistencias: r.asistencias.map((a) => ({
      estudianteId: a.estudianteId,
      estado: a.estado,
      nota: a.nota,
    })),
  };
}

export async function listRehearsals(bandaId?: string) {
  const rows = await prisma.rehearsal.findMany({
    where: bandaId ? { bandaId } : undefined,
    include: { asistencias: true },
    orderBy: { fecha: 'desc' },
  });
  return rows.map(mapRehearsal);
}

export async function createRehearsal(
  data: {
    bandaId: string;
    fecha: string;
    horaInicio: string;
    horaFin: string;
    lugar: string;
    seccion: string;
    objetivo: string;
    actividades: unknown[];
    observaciones: string;
    asistencias?: Array<{ estudianteId: string; estado: 'Presente' | 'Ausente' | 'Retraso' | 'Justificado'; nota: string }>;
  },
  actor: { id: string; nombre: string }
) {
  const created = await prisma.rehearsal.create({
    data: {
      bandaId: data.bandaId,
      fecha: new Date(data.fecha),
      horaInicio: data.horaInicio,
      horaFin: data.horaFin,
      lugar: data.lugar,
      seccion: data.seccion,
      objetivo: data.objetivo,
      actividades: data.actividades as object,
      observaciones: data.observaciones,
      ...(data.asistencias && data.asistencias.length > 0
        ? {
            asistencias: {
              create: data.asistencias.map((a) => ({
                estudianteId: a.estudianteId,
                estado: a.estado,
                nota: a.nota,
              })),
            },
          }
        : {}),
    },
    include: { asistencias: true },
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Ensayos',
    accion: `Programó ensayo para el ${data.fecha} (${data.seccion})`,
    tipo: 'exito',
  });

  return mapRehearsal(created);
}

export async function updateRehearsal(
  id: string,
  data: {
    bandaId: string;
    fecha: string;
    horaInicio: string;
    horaFin: string;
    lugar: string;
    seccion: string;
    objetivo: string;
    actividades: unknown[];
    observaciones: string;
  },
  actor: { id: string; nombre: string }
) {
  const existing = await prisma.rehearsal.findUnique({ where: { id } });
  if (!existing) throw notFound('Ensayo no encontrado.');

  const updated = await prisma.rehearsal.update({
    where: { id },
    data: {
      bandaId: data.bandaId,
      fecha: new Date(data.fecha),
      horaInicio: data.horaInicio,
      horaFin: data.horaFin,
      lugar: data.lugar,
      seccion: data.seccion,
      objetivo: data.objetivo,
      actividades: data.actividades as object,
      observaciones: data.observaciones,
    },
    include: { asistencias: true },
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Ensayos',
    accion: `Actualizó ensayo del ${data.fecha} (${data.seccion})`,
    tipo: 'exito',
  });

  return mapRehearsal(updated);
}

export async function deleteRehearsal(id: string, actor: { id: string; nombre: string }) {
  const existing = await prisma.rehearsal.findUnique({ where: { id } });
  if (!existing) throw notFound('Ensayo no encontrado.');

  await prisma.rehearsal.delete({ where: { id } });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Ensayos',
    accion: 'Eliminó registro de ensayo',
    tipo: 'alerta',
  });
}

export async function saveRehearsalAttendance(
  ensayoId: string,
  asistencias: Array<{
    estudianteId: string;
    estado: 'Presente' | 'Ausente' | 'Retraso' | 'Justificado';
    nota: string;
  }>,
  actor: { id: string; nombre: string }
) {
  const existing = await prisma.rehearsal.findUnique({ where: { id: ensayoId } });
  if (!existing) throw notFound('Ensayo no encontrado.');

  await prisma.$transaction(async (tx) => {
    for (const item of asistencias) {
      await tx.rehearsalAttendance.upsert({
        where: {
          ensayoId_estudianteId: {
            ensayoId,
            estudianteId: item.estudianteId,
          },
        },
        create: {
          ensayoId,
          estudianteId: item.estudianteId,
          estado: item.estado,
          nota: item.nota,
        },
        update: {
          estado: item.estado,
          nota: item.nota,
          registradoEn: new Date(),
        },
      });
    }
  });

  const presentes = asistencias.filter((a) => a.estado === 'Presente').length;
  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Asistencia',
    accion: `Registró asistencia de ensayo (${presentes}/${asistencias.length} presentes)`,
    tipo: 'exito',
  });

  const updated = await prisma.rehearsal.findUniqueOrThrow({
    where: { id: ensayoId },
    include: { asistencias: true },
  });
  return mapRehearsal(updated);
}

// EVENTOS
function mapEvent(e: {
  id: string;
  bandaId: string;
  nombre: string;
  fecha: Date;
  hora: string;
  ubicacion: string;
  institucionOrganizadora: string;
  programaMusical: unknown;
  ordenPresentacion: string;
  integrantesParticipantes: number;
  uniformesNecesarios: string;
  instrumentosNecesarios: string;
  estado: keyof typeof eventStatusFromDb;
  observaciones: string;
}) {
  return {
    id: e.id,
    bandaId: e.bandaId,
    nombre: e.nombre,
    fecha: toIsoDateOnly(e.fecha),
    hora: e.hora,
    ubicacion: e.ubicacion,
    institucionOrganizadora: e.institucionOrganizadora,
    programaMusical: Array.isArray(e.programaMusical) ? e.programaMusical : [],
    ordenPresentacion: e.ordenPresentacion,
    integrantesParticipantes: e.integrantesParticipantes,
    uniformesNecesarios: e.uniformesNecesarios,
    instrumentosNecesarios: e.instrumentosNecesarios,
    estado: eventStatusFromDb[e.estado],
    observaciones: e.observaciones,
  };
}

export async function listEvents(bandaId?: string) {
  const rows = await prisma.event.findMany({
    where: bandaId ? { bandaId } : undefined,
    orderBy: { fecha: 'asc' },
  });
  return rows.map(mapEvent);
}

export async function createEvent(
  data: {
    bandaId: string;
    nombre: string;
    fecha: string;
    hora: string;
    ubicacion: string;
    institucionOrganizadora: string;
    programaMusical: string[];
    ordenPresentacion: string;
    integrantesParticipantes: number;
    uniformesNecesarios: string;
    instrumentosNecesarios: string;
    estado: string;
    observaciones: string;
  },
  actor: { id: string; nombre: string }
) {
  const created = await prisma.event.create({
    data: {
      bandaId: data.bandaId,
      nombre: data.nombre,
      fecha: new Date(data.fecha),
      hora: data.hora,
      ubicacion: data.ubicacion,
      institucionOrganizadora: data.institucionOrganizadora,
      programaMusical: data.programaMusical as object,
      ordenPresentacion: data.ordenPresentacion,
      integrantesParticipantes: data.integrantesParticipantes,
      uniformesNecesarios: data.uniformesNecesarios,
      instrumentosNecesarios: data.instrumentosNecesarios,
      estado: eventStatusToDb[data.estado] ?? 'Confirmado',
      observaciones: data.observaciones,
    },
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Eventos',
    accion: `Creó presentación "${created.nombre}"`,
    tipo: 'exito',
  });

  return mapEvent(created);
}

export async function updateEvent(
  id: string,
  data: {
    bandaId: string;
    nombre: string;
    fecha: string;
    hora: string;
    ubicacion: string;
    institucionOrganizadora: string;
    programaMusical: string[];
    ordenPresentacion: string;
    integrantesParticipantes: number;
    uniformesNecesarios: string;
    instrumentosNecesarios: string;
    estado: string;
    observaciones: string;
  },
  actor: { id: string; nombre: string }
) {
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) throw notFound('Evento no encontrado.');

  const updated = await prisma.event.update({
    where: { id },
    data: {
      bandaId: data.bandaId,
      nombre: data.nombre,
      fecha: new Date(data.fecha),
      hora: data.hora,
      ubicacion: data.ubicacion,
      institucionOrganizadora: data.institucionOrganizadora,
      programaMusical: data.programaMusical as object,
      ordenPresentacion: data.ordenPresentacion,
      integrantesParticipantes: data.integrantesParticipantes,
      uniformesNecesarios: data.uniformesNecesarios,
      instrumentosNecesarios: data.instrumentosNecesarios,
      estado: eventStatusToDb[data.estado] ?? 'Confirmado',
      observaciones: data.observaciones,
    },
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Eventos',
    accion: `Actualizó presentación "${updated.nombre}"`,
    tipo: 'exito',
  });

  return mapEvent(updated);
}

export async function deleteEvent(id: string, actor: { id: string; nombre: string }) {
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) throw notFound('Evento no encontrado.');

  await prisma.event.delete({ where: { id } });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Eventos',
    accion: `Eliminó evento "${existing.nombre}" del calendario`,
    tipo: 'alerta',
  });
}

// REPERTORIO
function mapRepertoire(r: {
  id: string;
  bandaId: string;
  titulo: string;
  compositor: string;
  tonalidad: string;
  bpm: number;
  compas: string;
  duracion: string;
  partituraId: string | null;
  audioId: string | null;
  coreografiaId: string | null;
  eventoAsignadoId: string | null;
  solosYSecciones: unknown;
  observaciones: string;
}) {
  return {
    id: r.id,
    bandaId: r.bandaId,
    titulo: r.titulo,
    compositor: r.compositor,
    tonalidad: r.tonalidad,
    bpm: r.bpm,
    compas: r.compas,
    duracion: r.duracion,
    partituraId: r.partituraId ?? '',
    audioId: r.audioId ?? '',
    coreografiaId: r.coreografiaId ?? '',
    eventoAsignadoId: r.eventoAsignadoId ?? '',
    solosYSecciones: Array.isArray(r.solosYSecciones) ? r.solosYSecciones : [],
    observaciones: r.observaciones,
  };
}

export async function listRepertoire(bandaId?: string) {
  const rows = await prisma.repertoire.findMany({
    where: bandaId ? { bandaId } : undefined,
    orderBy: { creadoEn: 'desc' },
  });
  return rows.map(mapRepertoire);
}

export async function createRepertoire(
  data: {
    bandaId: string;
    titulo: string;
    compositor: string;
    tonalidad: string;
    bpm: number;
    compas: string;
    duracion: string;
    partituraId?: string;
    audioId?: string;
    coreografiaId?: string;
    eventoAsignadoId?: string;
    solosYSecciones: unknown[];
    observaciones: string;
  },
  actor: { id: string; nombre: string }
) {
  const created = await prisma.repertoire.create({
    data: {
      bandaId: data.bandaId,
      titulo: data.titulo,
      compositor: data.compositor,
      tonalidad: data.tonalidad,
      bpm: data.bpm,
      compas: data.compas,
      duracion: data.duracion,
      partituraId: data.partituraId || null,
      audioId: data.audioId || null,
      coreografiaId: data.coreografiaId || null,
      eventoAsignadoId: data.eventoAsignadoId || null,
      solosYSecciones: data.solosYSecciones as object,
      observaciones: data.observaciones,
    },
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Planificación Musical',
    accion: `Registró repertorio "${created.titulo}" (${created.tonalidad}, ${created.bpm} BPM)`,
    tipo: 'exito',
  });

  return mapRepertoire(created);
}

export async function updateRepertoire(
  id: string,
  data: {
    bandaId: string;
    titulo: string;
    compositor: string;
    tonalidad: string;
    bpm: number;
    compas: string;
    duracion: string;
    partituraId?: string;
    audioId?: string;
    coreografiaId?: string;
    eventoAsignadoId?: string;
    solosYSecciones: unknown[];
    observaciones: string;
  },
  actor: { id: string; nombre: string }
) {
  const existing = await prisma.repertoire.findUnique({ where: { id } });
  if (!existing) throw notFound('Obra de repertorio no encontrada.');

  const updated = await prisma.repertoire.update({
    where: { id },
    data: {
      bandaId: data.bandaId,
      titulo: data.titulo,
      compositor: data.compositor,
      tonalidad: data.tonalidad,
      bpm: data.bpm,
      compas: data.compas,
      duracion: data.duracion,
      partituraId: data.partituraId || null,
      audioId: data.audioId || null,
      coreografiaId: data.coreografiaId || null,
      eventoAsignadoId: data.eventoAsignadoId || null,
      solosYSecciones: data.solosYSecciones as object,
      observaciones: data.observaciones,
    },
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Planificación Musical',
    accion: `Actualizó repertorio "${updated.titulo}" (${updated.tonalidad}, ${updated.bpm} BPM)`,
    tipo: 'exito',
  });

  return mapRepertoire(updated);
}

export async function deleteRepertoire(id: string, actor: { id: string; nombre: string }) {
  const existing = await prisma.repertoire.findUnique({ where: { id } });
  if (!existing) throw notFound('Obra de repertorio no encontrada.');

  await prisma.repertoire.delete({ where: { id } });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Planificación Musical',
    accion: `Eliminó obra "${existing.titulo}" del repertorio`,
    tipo: 'alerta',
  });
}
