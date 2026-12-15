import { Prisma, RoleCode } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { recordActivity } from '../utils/audit.js';
import { badRequest, conflict, forbidden, notFound } from '../utils/errors.js';
import {
  bandStatusToDb,
  eventStatusToDb,
  instrumentStatusToDb,
  mapSafeUser,
} from '../utils/mappers.js';
import { hashPassword } from '../utils/password.js';
import { listBands } from './bands.service.js';
import { listInstrumentLoans, listInstruments } from './instruments.service.js';
import { listChoreographies, listCompositions, listLibraryItems } from './music.service.js';
import { listEvents, listRehearsals, listRepertoire } from './operations.service.js';
import { listStudents } from './students.service.js';

// -----------------------------------------------------------------------------
// USUARIOS Y ROLES (ADMIN)
// -----------------------------------------------------------------------------
export async function listUsers() {
  const rows = await prisma.user.findMany({
    include: { rol: true },
    orderBy: { creadoEn: 'asc' },
  });
  return rows.map(mapSafeUser);
}

export async function createUserByAdmin(
  data: {
    nombre: string;
    nickname: string;
    email: string;
    password: string;
    rol: RoleCode;
    cargo: string;
    institucion: string;
    telefono: string;
    avatar: string;
    biografia: string;
    especialidad?: string;
    activo: boolean;
  },
  actor: { id: string; nombre: string; rol?: string }
) {
  if (actor.rol && actor.rol !== 'Administrador') {
    throw forbidden('Solo un Administrador autorizado puede crear cuentas y asignar roles.');
  }
  const cleanEmail = data.email.trim().toLowerCase();
  const cleanNickname = data.nickname.trim().toLowerCase();
  const existsEmail = await prisma.user.findUnique({ where: { email: cleanEmail } });
  if (existsEmail) throw conflict('Ya existe un usuario con ese correo electrónico.');
  const existsNick = await prisma.user.findUnique({ where: { nickname: cleanNickname } });
  if (existsNick) throw conflict('Este nickname ya está en uso por otro usuario.');

  const role = await prisma.role.findUnique({ where: { codigo: data.rol } });
  if (!role) throw notFound(`Rol "${data.rol}" no encontrado.`);

  const passwordHash = await hashPassword(data.password);
  const created = await prisma.user.create({
    data: {
      rolId: role.id,
      nombre: data.nombre,
      nickname: cleanNickname,
      email: cleanEmail,
      passwordHash,
      cargo: data.cargo,
      institucion: data.institucion,
      telefono: data.telefono,
      avatarUrl: data.avatar || 'MB',
      biografia: data.biografia,
      especialidad: data.especialidad ?? null,
      activo: data.activo,
    },
    include: { rol: true },
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Usuarios',
    accion: `Creó usuario ${created.nombre} (${created.rol.codigo})`,
    tipo: 'exito',
  });

  return mapSafeUser(created);
}

export async function updateUserByAdmin(
  id: string,
  data: Partial<{
    nombre: string;
    nickname: string;
    email: string;
    password: string;
    rol: RoleCode;
    cargo: string;
    institucion: string;
    telefono: string;
    avatar: string;
    biografia: string;
    especialidad: string;
    activo: boolean;
  }>,
  actor: { id: string; nombre: string; rol?: string }
) {
  if (actor.rol && actor.rol !== 'Administrador') {
    throw forbidden('Solo un Administrador autorizado puede modificar usuarios y roles.');
  }
  const existing = await prisma.user.findUnique({
    where: { id },
    include: { rol: true },
  });
  if (!existing) throw notFound('Usuario no encontrado.');

  if (id === actor.id && data.rol && data.rol !== existing.rol.codigo) {
    throw forbidden('No puedes modificar tu propio rol para alterar privilegios.');
  }
  if (id === actor.id && data.activo === false) {
    throw badRequest('No puedes desactivar tu propia cuenta en sesión.');
  }

  let cleanEmail: string | undefined;
  if (data.email !== undefined) {
    cleanEmail = data.email.trim().toLowerCase();
    const dupEmail = await prisma.user.findFirst({
      where: { email: cleanEmail, NOT: { id } },
    });
    if (dupEmail) throw conflict('Ya existe un usuario con ese correo electrónico.');
  }

  let cleanNickname: string | undefined;
  if (data.nickname !== undefined) {
    cleanNickname = data.nickname.trim().toLowerCase();
    const dupNick = await prisma.user.findFirst({
      where: { nickname: cleanNickname, NOT: { id } },
    });
    if (dupNick) throw conflict('Este nickname ya está en uso por otro usuario.');
  }

  let rolId: string | undefined;
  if (data.rol) {
    const role = await prisma.role.findUnique({ where: { codigo: data.rol } });
    if (!role) throw notFound(`Rol "${data.rol}" no encontrado.`);
    rolId = role.id;
  }

  const passwordHash = data.password ? await hashPassword(data.password) : undefined;
  const updated = await prisma.user.update({
    where: { id },
    data: {
      ...(rolId ? { rolId } : {}),
      ...(data.nombre !== undefined ? { nombre: data.nombre } : {}),
      ...(cleanNickname !== undefined ? { nickname: cleanNickname } : {}),
      ...(cleanEmail !== undefined ? { email: cleanEmail } : {}),
      ...(passwordHash ? { passwordHash } : {}),
      ...(data.cargo !== undefined ? { cargo: data.cargo } : {}),
      ...(data.institucion !== undefined ? { institucion: data.institucion } : {}),
      ...(data.telefono !== undefined ? { telefono: data.telefono } : {}),
      ...(data.avatar !== undefined ? { avatarUrl: data.avatar } : {}),
      ...(data.biografia !== undefined ? { biografia: data.biografia } : {}),
      ...(data.especialidad !== undefined ? { especialidad: data.especialidad } : {}),
      ...(data.activo !== undefined ? { activo: data.activo } : {}),
    },
    include: { rol: true },
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Usuarios',
    accion: `Actualizó usuario ${updated.nombre} (${updated.rol.codigo})`,
    tipo: 'exito',
  });

  return mapSafeUser(updated);
}

export async function deleteUserByAdmin(id: string, actor: { id: string; nombre: string }) {
  if (id === actor.id) {
    throw badRequest('No puedes eliminar tu propia cuenta en sesión.');
  }
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw notFound('Usuario no encontrado.');

  await prisma.user.delete({ where: { id } });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Usuarios',
    accion: `Eliminó la cuenta de usuario ${existing.nombre}`,
    tipo: 'alerta',
  });
}

export async function listRoles() {
  const roles = await prisma.role.findMany({ orderBy: { creadoEn: 'asc' } });
  return roles.map((r) => ({
    rol: r.codigo,
    descripcion: r.descripcion || '',
    ...((r.permisos as Record<string, boolean>) || {}),
  }));
}

export async function updateRolePermissions(
  rolCodigo: RoleCode,
  patch: Record<string, unknown>,
  actor: { id: string; nombre: string }
) {
  const existing = await prisma.role.findUnique({ where: { codigo: rolCodigo } });
  if (!existing) throw notFound(`Rol "${rolCodigo}" no encontrado.`);

  const { descripcion, ...permPatch } = patch;
  const nextPermisos = {
    ...((existing.permisos as Record<string, boolean>) || {}),
    ...(permPatch as Record<string, boolean>),
  };

  const updated = await prisma.role.update({
    where: { codigo: rolCodigo },
    data: {
      ...(typeof descripcion === 'string' ? { descripcion } : {}),
      permisos: nextPermisos,
    },
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Seguridad',
    accion: `Actualizó matriz de permisos del rol ${rolCodigo}`,
    tipo: 'info',
  });

  return {
    rol: updated.codigo,
    descripcion: updated.descripcion || '',
    ...((updated.permisos as Record<string, boolean>) || {}),
  };
}

// -----------------------------------------------------------------------------
// CONFIGURACIÓN Y BITÁCORA
// -----------------------------------------------------------------------------
export async function getSystemConfig() {
  let config = await prisma.systemConfig.findUnique({ where: { id: 1 } });
  if (!config) {
    config = await prisma.systemConfig.create({ data: { id: 1 } });
  }
  return config;
}

export async function updateSystemConfig(
  patch: Prisma.SystemConfigUpdateInput,
  actor: { id: string; nombre: string }
) {
  await getSystemConfig();
  const updated = await prisma.systemConfig.update({
    where: { id: 1 },
    data: patch,
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Configuración',
    accion: 'Actualizó preferencias generales del sistema',
    tipo: 'info',
  });

  return updated;
}

export async function listActivityLogs(limit = 50) {
  const rows = await prisma.activityLog.findMany({
    orderBy: { creadoEn: 'desc' },
    take: limit,
  });
  return rows.map((a) => ({
    id: a.id,
    fecha: a.creadoEn.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
    usuario: a.usuario,
    modulo: a.modulo,
    accion: a.accion,
    tipo: a.tipo,
  }));
}

// -----------------------------------------------------------------------------
// RESPALDOS Y BOOTSTRAP COMPLETO
// -----------------------------------------------------------------------------
export async function buildDatabaseSnapshot(includeBackups = false) {
  const [
    usuarios,
    permisosRoles,
    bandas,
    estudiantes,
    instrumentos,
    asignaciones,
    archivosMusicales,
    coreografias,
    ensayos,
    eventos,
    repertorios,
    actividades,
    configuracion,
    composiciones,
    respaldos,
  ] = await Promise.all([
    listUsers(),
    listRoles(),
    listBands(),
    listStudents(),
    listInstruments(),
    listInstrumentLoans(),
    listLibraryItems(),
    listChoreographies(),
    listRehearsals(),
    listEvents(),
    listRepertoire(),
    listActivityLogs(40),
    getSystemConfig(),
    listCompositions(),
    includeBackups ? listBackups() : Promise.resolve([]),
  ]);

  return {
    usuarios,
    permisosRoles,
    bandas,
    estudiantes,
    instrumentos,
    asignaciones,
    archivosMusicales,
    coreografias,
    ensayos,
    eventos,
    repertorios,
    respaldos,
    actividades,
    configuracion,
    composiciones,
  };
}

function mapBackup(b: {
  id: string;
  nombre: string;
  tipo: string;
  fecha: Date;
  autor: string;
  tamanoKb: number;
  incluyeMultimedia: boolean;
  resumen: unknown;
  snapshotJson: unknown;
}) {
  return {
    id: b.id,
    nombre: b.nombre,
    tipo: b.tipo,
    fecha: b.fecha.toLocaleString('es-ES'),
    autor: b.autor,
    tamanoKb: b.tamanoKb,
    incluyeMultimedia: b.incluyeMultimedia,
    resumen: b.resumen,
    snapshotJson:
      typeof b.snapshotJson === 'string' ? b.snapshotJson : JSON.stringify(b.snapshotJson),
  };
}

export async function listBackups() {
  const rows = await prisma.systemBackup.findMany({ orderBy: { fecha: 'desc' } });
  return rows.map(mapBackup);
}

export async function createBackup(
  input: { nombre?: string; tipo?: string },
  actor: { id: string; nombre: string }
) {
  const snapshot = await buildDatabaseSnapshot(false);
  const raw = JSON.stringify(snapshot);
  const tamanoKb = Number((Buffer.byteLength(raw, 'utf8') / 1024).toFixed(1));
  const tipo = input.tipo || 'Manual';
  const nombre =
    input.nombre || `Respaldo ${tipo} — ${new Date().toLocaleDateString('es-ES')}`;

  const created = await prisma.systemBackup.create({
    data: {
      nombre,
      tipo,
      autor: actor.nombre,
      tamanoKb,
      incluyeMultimedia: snapshot.configuracion.incluirMultimediaEnBackup,
      resumen: {
        bandas: snapshot.bandas.length,
        estudiantes: snapshot.estudiantes.length,
        instrumentos: snapshot.instrumentos.length,
        coreografias: snapshot.coreografias.length,
        ensayos: snapshot.ensayos.length,
        archivos: snapshot.archivosMusicales.length,
      },
      snapshotJson: snapshot as unknown as Prisma.InputJsonValue,
    },
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Backups',
    accion: `Generó copia de seguridad "${created.nombre}" (${tamanoKb} KB)`,
    tipo: 'exito',
  });

  return mapBackup(created);
}

export async function deleteBackup(id: string, actor: { id: string; nombre: string }) {
  const existing = await prisma.systemBackup.findUnique({ where: { id } });
  if (!existing) throw notFound('Respaldo no encontrado.');

  await prisma.systemBackup.delete({ where: { id } });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Backups',
    accion: `Eliminó copia de seguridad "${existing.nombre}"`,
    tipo: 'info',
  });
}

// -----------------------------------------------------------------------------
// REPORTES AGREGADOS DESDE POSTGRESQL
// -----------------------------------------------------------------------------
export async function getReportSummary(bandaId?: string) {
  const whereBand = bandaId ? { bandaId } : undefined;
  const [studentsCount, instrumentsByState, rehearsalsCount, eventsCount, activeLoans] =
    await Promise.all([
      prisma.student.count({ where: whereBand }),
      prisma.instrument.groupBy({
        by: ['estado'],
        where: whereBand,
        _count: { _all: true },
      }),
      prisma.rehearsal.count({ where: whereBand }),
      prisma.event.count({ where: whereBand }),
      prisma.instrumentLoan.count({ where: { estadoPrestamo: 'Activo' } }),
    ]);

  return {
    studentsCount,
    instrumentsByState,
    rehearsalsCount,
    eventsCount,
    activeLoans,
  };
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(v: unknown): v is string {
  return typeof v === 'string' && UUID_REGEX.test(v);
}

export async function restoreBackupById(id: string, actor: { id: string; nombre: string }) {
  const bkp = await prisma.systemBackup.findUnique({ where: { id } });
  if (!bkp) throw notFound('Respaldo no encontrado.');

  const parsed =
    typeof bkp.snapshotJson === 'string'
      ? JSON.parse(bkp.snapshotJson)
      : (bkp.snapshotJson as Record<string, unknown>);

  return restoreSnapshotObject(parsed, bkp.nombre, actor);
}

export async function restoreSnapshotObject(
  snapshot: Record<string, unknown>,
  sourceName: string,
  actor: { id: string; nombre: string }
) {
  if (!Array.isArray(snapshot.bandas) || !Array.isArray(snapshot.estudiantes)) {
    throw badRequest('El respaldo no tiene una estructura válida de MARCHCORE.');
  }

  // Crear respaldo de seguridad previo a la restauración
  await createBackup(
    {
      nombre: `Pre-Restauración (${new Date().toLocaleTimeString('es-ES')})`,
      tipo: 'Pre-Restauración',
    },
    actor
  );

  await prisma.$transaction(
    async (tx) => {
      // Restaurar configuración si viene en el snapshot
      if (snapshot.configuracion && typeof snapshot.configuracion === 'object') {
        const cfg = snapshot.configuracion as Record<string, unknown>;
        await tx.systemConfig.upsert({
          where: { id: 1 },
          create: {
            id: 1,
            unidadMedidaCampo: String(cfg.unidadMedidaCampo ?? 'yardas'),
            tamanoPasoEstandar: String(cfg.tamanoPasoEstandar ?? '8-a-5'),
            bpmPredeterminado: Number(cfg.bpmPredeterminado ?? 120),
            respaldoAutomatico: Boolean(cfg.respaldoAutomatico ?? true),
            frecuenciaRespaldo: String(cfg.frecuenciaRespaldo ?? 'Diario'),
            incluirMultimediaEnBackup: Boolean(cfg.incluirMultimediaEnBackup ?? true),
            mostrarCoordenadasEnVivo: Boolean(cfg.mostrarCoordenadasEnVivo ?? true),
            sonidoMetronomoSimulador: Boolean(cfg.sonidoMetronomoSimulador ?? true),
            institucionPrincipal: String(cfg.institucionPrincipal ?? 'Institución Educativa'),
            cicloEscolar: String(cfg.cicloEscolar ?? 'Gestión 2026'),
          },
          update: {
            unidadMedidaCampo: String(cfg.unidadMedidaCampo ?? 'yardas'),
            tamanoPasoEstandar: String(cfg.tamanoPasoEstandar ?? '8-a-5'),
            bpmPredeterminado: Number(cfg.bpmPredeterminado ?? 120),
            respaldoAutomatico: Boolean(cfg.respaldoAutomatico ?? true),
            frecuenciaRespaldo: String(cfg.frecuenciaRespaldo ?? 'Diario'),
            incluirMultimediaEnBackup: Boolean(cfg.incluirMultimediaEnBackup ?? true),
            mostrarCoordenadasEnVivo: Boolean(cfg.mostrarCoordenadasEnVivo ?? true),
            sonidoMetronomoSimulador: Boolean(cfg.sonidoMetronomoSimulador ?? true),
            institucionPrincipal: String(cfg.institucionPrincipal ?? 'Institución Educativa'),
            cicloEscolar: String(cfg.cicloEscolar ?? 'Gestión 2026'),
          },
        });
      }

      // Limpiar tablas operativas dependientes preservando usuarios, roles y respaldos
      await tx.repertoire.deleteMany();
      await tx.event.deleteMany();
      await tx.rehearsal.deleteMany();
      await tx.choreography.deleteMany();
      await tx.composition.deleteMany();
      await tx.musicLibraryItem.deleteMany();
      await tx.instrumentLoan.deleteMany();
      await tx.instrument.deleteMany();
      await tx.student.deleteMany();
      await tx.band.deleteMany();

      const bandIdMap = new Map<string, string>();
      for (const raw of snapshot.bandas as Array<Record<string, unknown>>) {
        const oldId = String(raw.id ?? '');
        const created = await tx.band.create({
          data: {
            ...(isUuid(oldId) ? { id: oldId } : {}),
            nombre: String(raw.nombre ?? 'Banda'),
            institucion: String(raw.institucion ?? ''),
            logotipo: String(raw.logotipo ?? '🎺'),
            ubicacion: String(raw.ubicacion ?? ''),
            fechaCreacion: raw.fechaCreacion ? new Date(String(raw.fechaCreacion)) : new Date(),
            descripcion: String(raw.descripcion ?? ''),
            instructorResponsable: String(raw.instructorResponsable ?? ''),
            cantidadMeta: Number(raw.cantidadMeta ?? 60),
            estado: bandStatusToDb[String(raw.estado ?? 'Activa')] ?? 'Activa',
            colorDistintivo: String(raw.colorDistintivo ?? '#38BDF8'),
          },
        });
        bandIdMap.set(oldId, created.id);
      }

      const studentIdMap = new Map<string, string>();
      for (const raw of snapshot.estudiantes as Array<Record<string, unknown>>) {
        const oldId = String(raw.id ?? '');
        const bandaId = bandIdMap.get(String(raw.bandaId ?? ''));
        if (!bandaId) continue;
        const created = await tx.student.create({
          data: {
            ...(isUuid(oldId) ? { id: oldId } : {}),
            bandaId,
            numeroIntegrante: String(raw.numeroIntegrante ?? 'M-01'),
            nombreCompleto: String(raw.nombreCompleto ?? 'Estudiante'),
            fotografiaUrl: String(raw.fotografia ?? ''),
            edad: Number(raw.edad ?? 16),
            curso: String(raw.curso ?? ''),
            instrumento: String(raw.instrumento ?? ''),
            seccion: String(raw.seccion ?? 'Viento Metal'),
            fechaIngreso: raw.fechaIngreso ? new Date(String(raw.fechaIngreso)) : new Date(),
            observaciones: String(raw.observaciones ?? ''),
            estado: raw.estado === 'Inactivo' ? 'Inactivo' : 'Activo',
          },
        });
        studentIdMap.set(oldId, created.id);
      }

      if (Array.isArray(snapshot.instrumentos)) {
        for (const raw of snapshot.instrumentos as Array<Record<string, unknown>>) {
          const oldId = String(raw.id ?? '');
          const bandaId = bandIdMap.get(String(raw.bandaId ?? ''));
          if (!bandaId) continue;
          const respId = raw.responsableId ? studentIdMap.get(String(raw.responsableId)) ?? null : null;
          await tx.instrument.create({
            data: {
              ...(isUuid(oldId) ? { id: oldId } : {}),
              bandaId,
              nombre: String(raw.nombre ?? 'Instrumento'),
              tipo: String(raw.tipo ?? 'Viento Metal'),
              marca: String(raw.marca ?? ''),
              modelo: raw.modelo ? String(raw.modelo) : null,
              numeroSerie: raw.numeroSerie ? String(raw.numeroSerie) : null,
              cantidad: Number(raw.cantidad ?? 1),
              ubicacion: String(raw.ubicacion ?? 'Almacén Central'),
              fechaAdquisicion: raw.fechaAdquisicion ? new Date(String(raw.fechaAdquisicion)) : null,
              estado: instrumentStatusToDb[String(raw.estado ?? 'Disponible')] ?? 'Disponible',
              responsableEstudianteId: respId,
              responsableNombre: String(raw.responsableNombre ?? 'En Almacén Central'),
              fechaAsignacion: raw.fechaAsignacion ? new Date(String(raw.fechaAsignacion)) : null,
              observaciones: String(raw.observaciones ?? ''),
            },
          });
        }
      }

      if (Array.isArray(snapshot.ensayos)) {
        for (const raw of snapshot.ensayos as Array<Record<string, unknown>>) {
          const bandaId = bandIdMap.get(String(raw.bandaId ?? ''));
          if (!bandaId) continue;
          const asistencias = Array.isArray(raw.asistencias)
            ? (raw.asistencias as Array<Record<string, unknown>>)
                .map((a) => {
                  const estId = studentIdMap.get(String(a.estudianteId ?? ''));
                  return estId
                    ? {
                        estudianteId: estId,
                        estado: (a.estado as 'Presente' | 'Ausente' | 'Retraso' | 'Justificado') ?? 'Presente',
                        nota: String(a.nota ?? ''),
                      }
                    : null;
                })
                .filter((x): x is NonNullable<typeof x> => Boolean(x))
            : [];
          await tx.rehearsal.create({
            data: {
              bandaId,
              fecha: raw.fecha ? new Date(String(raw.fecha)) : new Date(),
              horaInicio: String(raw.horaInicio ?? '15:00'),
              horaFin: String(raw.horaFin ?? '17:00'),
              lugar: String(raw.lugar ?? ''),
              seccion: String(raw.seccion ?? 'Banda Completa'),
              objetivo: String(raw.objetivo ?? ''),
              actividades: (Array.isArray(raw.actividades) ? raw.actividades : []) as Prisma.InputJsonValue,
              observaciones: String(raw.observaciones ?? ''),
              ...(asistencias.length > 0 ? { asistencias: { create: asistencias } } : {}),
            },
          });
        }
      }

      if (Array.isArray(snapshot.eventos)) {
        for (const raw of snapshot.eventos as Array<Record<string, unknown>>) {
          const bandaId = bandIdMap.get(String(raw.bandaId ?? ''));
          if (!bandaId) continue;
          await tx.event.create({
            data: {
              bandaId,
              nombre: String(raw.nombre ?? 'Evento'),
              fecha: raw.fecha ? new Date(String(raw.fecha)) : new Date(),
              hora: String(raw.hora ?? '10:00'),
              ubicacion: String(raw.ubicacion ?? ''),
              institucionOrganizadora: String(raw.institucionOrganizadora ?? ''),
              programaMusical: (Array.isArray(raw.programaMusical) ? raw.programaMusical : []) as Prisma.InputJsonValue,
              ordenPresentacion: String(raw.ordenPresentacion ?? ''),
              integrantesParticipantes: Number(raw.integrantesParticipantes ?? 50),
              uniformesNecesarios: String(raw.uniformesNecesarios ?? ''),
              instrumentosNecesarios: String(raw.instrumentosNecesarios ?? ''),
              estado: eventStatusToDb[String(raw.estado ?? 'Confirmado')] ?? 'Confirmado',
              observaciones: String(raw.observaciones ?? ''),
            },
          });
        }
      }
    },
    { timeout: 30000 }
  );

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Backups',
    accion: `Restauró el sistema desde el respaldo "${sourceName}"`,
    tipo: 'alerta',
  });

  return buildDatabaseSnapshot(true);
}

export async function getDetailedReport(
  category:
    | 'estudiantes'
    | 'asistencia'
    | 'instrumentos'
    | 'ensayos'
    | 'presentaciones'
    | 'repertorios'
    | 'actividades',
  bandaId?: string
) {
  const whereBand = bandaId ? { bandaId } : undefined;
  switch (category) {
    case 'estudiantes': {
      const rows = await listStudents(bandaId);
      return {
        title: 'Reporte Oficial de Estudiantes Registrados',
        headers: ['Código', 'Estudiante', 'Edad', 'Curso', 'Instrumento', 'Sección', 'Ingreso', 'Estado'],
        rows: rows.map((e) => [
          e.numeroIntegrante,
          e.nombreCompleto,
          e.edad,
          e.curso,
          e.instrumento,
          e.seccion,
          e.fechaIngreso,
          e.estado,
        ]),
      };
    }
    case 'asistencia': {
      const [students, rehearsals] = await Promise.all([
        listStudents(bandaId),
        listRehearsals(bandaId),
      ]);
      return {
        title: 'Reporte Consolidado de Asistencia por Estudiante',
        headers: ['Código', 'Estudiante', 'Sección', 'Presentes', 'Retrasos', 'Justificados', 'Ausentes', '% Cumplimiento'],
        rows: students.map((est) => {
          const recs = rehearsals.flatMap((r) => r.asistencias).filter((a) => a.estudianteId === est.id);
          const pres = recs.filter((a) => a.estado === 'Presente').length;
          const ret = recs.filter((a) => a.estado === 'Retraso').length;
          const just = recs.filter((a) => a.estado === 'Justificado').length;
          const aus = recs.filter((a) => a.estado === 'Ausente').length;
          const pct = Math.round(((pres + ret) / (recs.length || 1)) * 100);
          return [est.numeroIntegrante, est.nombreCompleto, est.seccion, pres, ret, just, aus, `${pct}%`];
        }),
      };
    }
    case 'instrumentos': {
      const rows = await listInstruments(bandaId);
      return {
        title: 'Inventario General de Instrumentos',
        headers: ['Instrumento', 'Tipo', 'Marca', 'Modelo', 'Serie', 'Estado', 'Responsable'],
        rows: rows.map((i) => [
          i.nombre,
          i.tipo,
          i.marca,
          i.modelo || '—',
          i.numeroSerie || 'S/N',
          i.estado,
          i.responsableNombre,
        ]),
      };
    }
    case 'ensayos': {
      const rows = await listRehearsals(bandaId);
      return {
        title: 'Historial de Ensayos',
        headers: ['Fecha', 'Horario', 'Lugar', 'Sección', 'Objetivo', 'Asistencias'],
        rows: rows.map((r) => [
          r.fecha,
          `${r.horaInicio} - ${r.horaFin}`,
          r.lugar,
          r.seccion,
          r.objetivo,
          r.asistencias.length,
        ]),
      };
    }
    case 'presentaciones': {
      const rows = await listEvents(bandaId);
      return {
        title: 'Calendario de Presentaciones y Eventos',
        headers: ['Evento', 'Fecha', 'Hora', 'Ubicación', 'Organizador', 'Estado'],
        rows: rows.map((e) => [e.nombre, e.fecha, e.hora, e.ubicacion, e.institucionOrganizadora, e.estado]),
      };
    }
    case 'repertorios': {
      const rows = await listRepertoire(bandaId);
      return {
        title: 'Repertorio Musical Planificado',
        headers: ['Título', 'Compositor', 'Tonalidad', 'BPM', 'Compás', 'Duración'],
        rows: rows.map((r) => [r.titulo, r.compositor, r.tonalidad, r.bpm, r.compas, r.duracion]),
      };
    }
    case 'actividades': {
      const rows = await listActivityLogs(100);
      return {
        title: 'Bitácora de Actividades y Auditoría',
        headers: ['Hora', 'Usuario', 'Módulo', 'Acción', 'Tipo'],
        rows: rows.map((a) => [a.fecha, a.usuario, a.modulo, a.accion, a.tipo]),
      };
    }
  }
}
