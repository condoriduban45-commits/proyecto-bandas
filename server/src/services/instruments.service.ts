import { prisma } from '../config/prisma.js';
import { recordActivity } from '../utils/audit.js';
import { conflict, badRequest, notFound } from '../utils/errors.js';
import { instrumentStatusFromDb, instrumentStatusToDb, toIsoDateOnly } from '../utils/mappers.js';

function mapInstrument(i: {
  id: string;
  bandaId: string;
  nombre: string;
  tipo: string;
  marca: string;
  modelo: string | null;
  numeroSerie: string | null;
  estado: keyof typeof instrumentStatusFromDb;
  cantidad: number;
  ubicacion: string;
  fechaAdquisicion: Date | null;
  responsableEstudianteId: string | null;
  responsableNombre: string;
  fechaAsignacion: Date | null;
  observaciones: string;
}) {
  return {
    id: i.id,
    bandaId: i.bandaId,
    nombre: i.nombre,
    tipo: i.tipo,
    marca: i.marca,
    modelo: i.modelo ?? '',
    numeroSerie: i.numeroSerie ?? '',
    estado: instrumentStatusFromDb[i.estado],
    cantidad: i.cantidad,
    ubicacion: i.ubicacion,
    fechaAdquisicion: toIsoDateOnly(i.fechaAdquisicion),
    responsableId: i.responsableEstudianteId ?? '',
    responsableNombre: i.responsableNombre,
    fechaAsignacion: toIsoDateOnly(i.fechaAsignacion),
    observaciones: i.observaciones,
  };
}

function mapLoan(l: {
  id: string;
  instrumentoId: string;
  estudianteId: string;
  fechaAsignacion: Date;
  fechaDevolucion: Date | null;
  estadoPrestamo: 'Activo' | 'Devuelto';
  estadoEntrega: string;
  estadoDevolucion: string | null;
  observaciones: string;
  instrumento: { nombre: string; numeroSerie: string | null };
  estudiante: { nombreCompleto: string };
}) {
  return {
    id: l.id,
    instrumentoId: l.instrumentoId,
    instrumentoNombre: l.instrumento.nombre,
    numeroSerie: l.instrumento.numeroSerie ?? 'S/N',
    estudianteId: l.estudianteId,
    estudianteNombre: l.estudiante.nombreCompleto,
    fechaAsignacion: toIsoDateOnly(l.fechaAsignacion),
    fechaDevolucion: l.fechaDevolucion ? toIsoDateOnly(l.fechaDevolucion) : undefined,
    estadoPrestamo: l.estadoPrestamo,
    estadoEntrega: l.estadoEntrega,
    estadoDevolucion: l.estadoDevolucion ?? undefined,
    observaciones: l.observaciones,
  };
}

export async function listInstruments(bandaId?: string) {
  const rows = await prisma.instrument.findMany({
    where: bandaId ? { bandaId } : undefined,
    orderBy: { creadoEn: 'desc' },
  });
  return rows.map(mapInstrument);
}

export async function listInstrumentLoans(instrumentoId?: string) {
  const rows = await prisma.instrumentLoan.findMany({
    where: instrumentoId ? { instrumentoId } : undefined,
    include: {
      instrumento: { select: { nombre: true, numeroSerie: true } },
      estudiante: { select: { nombreCompleto: true } },
    },
    orderBy: { creadoEn: 'desc' },
  });
  return rows.map(mapLoan);
}

export async function createInstrument(
  data: {
    bandaId: string;
    nombre: string;
    tipo: string;
    marca: string;
    modelo: string | null;
    numeroSerie: string | null;
    estado: string;
    cantidad?: number;
    ubicacion?: string;
    fechaAdquisicion?: string | null;
    responsableId: string;
    responsableNombre: string;
    fechaAsignacion: string;
    observaciones: string;
  },
  actor: { id: string; nombre: string }
) {
  if (data.numeroSerie) {
    const dup = await prisma.instrument.findUnique({ where: { numeroSerie: data.numeroSerie } });
    if (dup) throw conflict('Ya existe un instrumento registrado con ese número de serie.');
  }

  const result = await prisma.$transaction(async (tx) => {
    const responsableEstudianteId = data.responsableId || null;
    let responsableNombre = data.responsableNombre || 'En Almacén Central';
    if (responsableEstudianteId) {
      const est = await tx.student.findUnique({ where: { id: responsableEstudianteId } });
      if (!est) throw badRequest('El estudiante responsable especificado no existe.');
      responsableNombre = est.nombreCompleto;
    }

    const created = await tx.instrument.create({
      data: {
        bandaId: data.bandaId,
        nombre: data.nombre,
        tipo: data.tipo,
        marca: data.marca,
        modelo: data.modelo ?? null,
        numeroSerie: data.numeroSerie ?? null,
        estado: instrumentStatusToDb[data.estado] ?? 'Disponible',
        cantidad: data.cantidad ?? 1,
        ubicacion: data.ubicacion || 'Almacén Central',
        fechaAdquisicion: data.fechaAdquisicion ? new Date(data.fechaAdquisicion) : null,
        responsableEstudianteId,
        responsableNombre,
        fechaAsignacion: data.fechaAsignacion ? new Date(data.fechaAsignacion) : null,
        observaciones: data.observaciones,
      },
    });

    if (created.estado === 'Prestado' && responsableEstudianteId) {
      await tx.instrumentLoan.create({
        data: {
          instrumentoId: created.id,
          estudianteId: responsableEstudianteId,
          fechaAsignacion: created.fechaAsignacion ?? new Date(),
          estadoPrestamo: 'Activo',
          estadoEntrega: 'Óptimo',
          observaciones: data.observaciones,
          autorizadoPorId: actor.id,
        },
      });
    }

    return created;
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Instrumentos',
    accion: `Registró instrumento ${result.nombre} (${result.numeroSerie})`,
    tipo: 'exito',
  });

  return mapInstrument(result);
}

export async function updateInstrument(
  id: string,
  data: {
    bandaId: string;
    nombre: string;
    tipo: string;
    marca: string;
    modelo: string | null;
    numeroSerie: string | null;
    estado: string;
    cantidad?: number;
    ubicacion?: string;
    fechaAdquisicion?: string | null;
    responsableId: string;
    responsableNombre: string;
    fechaAsignacion: string;
    observaciones: string;
  },
  actor: { id: string; nombre: string }
) {
  const existing = await prisma.instrument.findUnique({ where: { id } });
  if (!existing) throw notFound('Instrumento no encontrado.');

  if (data.numeroSerie) {
    const dup = await prisma.instrument.findFirst({
      where: { numeroSerie: data.numeroSerie, NOT: { id } },
    });
    if (dup) throw conflict('Ya existe otro instrumento con ese número de serie.');
  }

  const result = await prisma.$transaction(async (tx) => {
    const responsableEstudianteId = data.responsableId || null;
    let responsableNombre = data.responsableNombre || 'En Almacén Central';
    if (responsableEstudianteId) {
      const est = await tx.student.findUnique({ where: { id: responsableEstudianteId } });
      if (!est) throw badRequest('El estudiante responsable especificado no existe.');
      responsableNombre = est.nombreCompleto;
    }

    const nextStatus = instrumentStatusToDb[data.estado] ?? 'Disponible';
    const updated = await tx.instrument.update({
      where: { id },
      data: {
        bandaId: data.bandaId,
        nombre: data.nombre,
        tipo: data.tipo,
        marca: data.marca,
        modelo: data.modelo ?? null,
        numeroSerie: data.numeroSerie ?? null,
        estado: nextStatus,
        ...(data.cantidad !== undefined ? { cantidad: data.cantidad } : {}),
        ...(data.ubicacion !== undefined ? { ubicacion: data.ubicacion || 'Almacén Central' } : {}),
        ...(data.fechaAdquisicion !== undefined
          ? { fechaAdquisicion: data.fechaAdquisicion ? new Date(data.fechaAdquisicion) : null }
          : {}),
        responsableEstudianteId,
        responsableNombre,
        fechaAsignacion: data.fechaAsignacion ? new Date(data.fechaAsignacion) : null,
        observaciones: data.observaciones,
      },
    });

    // Cerrar préstamos activos si pasa a Disponible o cambia de responsable
    if (nextStatus === 'Disponible' || existing.responsableEstudianteId !== responsableEstudianteId) {
      await tx.instrumentLoan.updateMany({
        where: { instrumentoId: id, estadoPrestamo: 'Activo' },
        data: {
          estadoPrestamo: 'Devuelto',
          fechaDevolucion: new Date(),
          estadoDevolucion: 'Devuelto por actualización de inventario',
          devueltoAId: actor.id,
        },
      });
    }

    if (
      nextStatus === 'Prestado' &&
      responsableEstudianteId &&
      existing.responsableEstudianteId !== responsableEstudianteId
    ) {
      await tx.instrumentLoan.create({
        data: {
          instrumentoId: id,
          estudianteId: responsableEstudianteId,
          fechaAsignacion: updated.fechaAsignacion ?? new Date(),
          estadoPrestamo: 'Activo',
          estadoEntrega: 'Óptimo',
          observaciones: data.observaciones,
          autorizadoPorId: actor.id,
        },
      });
    }

    return updated;
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Instrumentos',
    accion: `Actualizó instrumento ${result.nombre} (${result.numeroSerie})`,
    tipo: 'exito',
  });

  return mapInstrument(result);
}

export async function loanInstrument(
  instrumentId: string,
  payload: { estudianteId: string; fechaAsignacion?: string; estadoEntrega: string; observaciones: string },
  actor: { id: string; nombre: string }
) {
  const result = await prisma.$transaction(async (tx) => {
    const inst = await tx.instrument.findUnique({ where: { id: instrumentId } });
    if (!inst) throw notFound('Instrumento no encontrado.');

    const student = await tx.student.findUnique({ where: { id: payload.estudianteId } });
    if (!student) throw notFound('Estudiante no encontrado.');

    // Cerrar cualquier préstamo previo abierto por seguridad
    await tx.instrumentLoan.updateMany({
      where: { instrumentoId: instrumentId, estadoPrestamo: 'Activo' },
      data: { estadoPrestamo: 'Devuelto', fechaDevolucion: new Date(), devueltoAId: actor.id },
    });

    const assignDate = payload.fechaAsignacion ? new Date(payload.fechaAsignacion) : new Date();
    const updatedInst = await tx.instrument.update({
      where: { id: instrumentId },
      data: {
        estado: 'Prestado',
        responsableEstudianteId: student.id,
        responsableNombre: student.nombreCompleto,
        fechaAsignacion: assignDate,
      },
    });

    const loan = await tx.instrumentLoan.create({
      data: {
        instrumentoId: instrumentId,
        estudianteId: student.id,
        fechaAsignacion: assignDate,
        estadoPrestamo: 'Activo',
        estadoEntrega: payload.estadoEntrega,
        observaciones: payload.observaciones,
        autorizadoPorId: actor.id,
      },
      include: {
        instrumento: { select: { nombre: true, numeroSerie: true } },
        estudiante: { select: { nombreCompleto: true } },
      },
    });

    return { updatedInst, loan };
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Instrumentos',
    accion: `Prestó ${result.updatedInst.nombre} a ${result.loan.estudiante.nombreCompleto}`,
    tipo: 'exito',
  });

  return {
    instrumento: mapInstrument(result.updatedInst),
    asignacion: mapLoan(result.loan),
  };
}

export async function returnInstrument(
  instrumentId: string,
  payload: {
    fechaDevolucion?: string;
    estadoDevolucion: string;
    estadoInstrumentoFinal: 'Disponible' | 'En Mantenimiento' | 'Dañado';
    observaciones: string;
  },
  actor: { id: string; nombre: string }
) {
  const result = await prisma.$transaction(async (tx) => {
    const inst = await tx.instrument.findUnique({ where: { id: instrumentId } });
    if (!inst) throw notFound('Instrumento no encontrado.');

    const returnDate = payload.fechaDevolucion ? new Date(payload.fechaDevolucion) : new Date();
    const nextDbStatus = instrumentStatusToDb[payload.estadoInstrumentoFinal] ?? 'Disponible';

    await tx.instrumentLoan.updateMany({
      where: { instrumentoId: instrumentId, estadoPrestamo: 'Activo' },
      data: {
        estadoPrestamo: 'Devuelto',
        fechaDevolucion: returnDate,
        estadoDevolucion: payload.estadoDevolucion,
        observaciones: payload.observaciones || undefined,
        devueltoAId: actor.id,
      },
    });

    const updatedInst = await tx.instrument.update({
      where: { id: instrumentId },
      data: {
        estado: nextDbStatus,
        responsableEstudianteId: null,
        responsableNombre:
          nextDbStatus === 'Disponible' ? 'En Almacén Central' : 'Sin asignar (Taller)',
        fechaAsignacion: returnDate,
      },
    });

    return updatedInst;
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Instrumentos',
    accion: `Registró devolución de ${result.nombre} (${result.numeroSerie}) → ${payload.estadoInstrumentoFinal}`,
    tipo: 'info',
  });

  return mapInstrument(result);
}

export async function deleteInstrument(id: string, actor: { id: string; nombre: string }) {
  const existing = await prisma.instrument.findUnique({ where: { id } });
  if (!existing) throw notFound('Instrumento no encontrado.');

  await prisma.instrument.delete({ where: { id } });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Instrumentos',
    accion: `Dio de baja el instrumento ${existing.nombre} (${existing.numeroSerie})`,
    tipo: 'alerta',
  });
}
