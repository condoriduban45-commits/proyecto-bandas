import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { recordActivity } from '../utils/audit.js';
import { notFound } from '../utils/errors.js';
import { toIsoDateOnly } from '../utils/mappers.js';

// -----------------------------------------------------------------------------
// BIBLIOTECA MUSICAL
// -----------------------------------------------------------------------------
function mapLibraryItem(a: {
  id: string;
  bandaId: string;
  mediaFileId: string | null;
  nombre: string;
  categoria: string;
  descripcion: string;
  duracion: string;
  tonalidad: string;
  bpm: number;
  compas: string;
  fechaSubida: Date;
  instrumentoDestino: string | null;
  arreglista: string | null;
  synthPreset: string | null;
  audioDataUrl: string | null;
  pdfDataUrl: string | null;
  notasPartitura: unknown;
}) {
  return {
    id: a.id,
    bandaId: a.bandaId,
    mediaFileId: a.mediaFileId ?? undefined,
    nombre: a.nombre,
    categoria: a.categoria,
    descripcion: a.descripcion,
    duracion: a.duracion,
    tonalidad: a.tonalidad,
    bpm: a.bpm,
    compas: a.compas,
    fechaSubida: toIsoDateOnly(a.fechaSubida),
    instrumentoDestino: a.instrumentoDestino ?? undefined,
    arreglista: a.arreglista ?? undefined,
    synthPreset: a.synthPreset ?? undefined,
    audioDataUrl: a.audioDataUrl ?? undefined,
    pdfDataUrl: a.pdfDataUrl ?? undefined,
    notasPartitura: Array.isArray(a.notasPartitura) ? a.notasPartitura : undefined,
  };
}

export async function listLibraryItems(bandaId?: string) {
  const rows = await prisma.musicLibraryItem.findMany({
    where: bandaId ? { bandaId } : undefined,
    orderBy: { creadoEn: 'desc' },
  });
  return rows.map(mapLibraryItem);
}

export async function createLibraryItem(
  data: {
    bandaId: string;
    mediaFileId?: string | null;
    nombre: string;
    categoria: string;
    descripcion: string;
    duracion: string;
    tonalidad: string;
    bpm: number;
    compas: string;
    fechaSubida?: string;
    instrumentoDestino?: string;
    arreglista?: string;
    synthPreset?: string;
    audioDataUrl?: string;
    pdfDataUrl?: string;
    notasPartitura?: unknown[];
  },
  actor: { id: string; nombre: string }
) {
  const created = await prisma.musicLibraryItem.create({
    data: {
      bandaId: data.bandaId,
      mediaFileId: data.mediaFileId ?? null,
      nombre: data.nombre,
      categoria: data.categoria,
      descripcion: data.descripcion,
      duracion: data.duracion,
      tonalidad: data.tonalidad,
      bpm: data.bpm,
      compas: data.compas,
      fechaSubida: data.fechaSubida ? new Date(data.fechaSubida) : new Date(),
      instrumentoDestino: data.instrumentoDestino ?? null,
      arreglista: data.arreglista ?? null,
      synthPreset: data.synthPreset ?? null,
      audioDataUrl: data.audioDataUrl ?? null,
      pdfDataUrl: data.pdfDataUrl ?? null,
      notasPartitura: data.notasPartitura ? (data.notasPartitura as Prisma.InputJsonValue) : Prisma.JsonNull,
    },
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Biblioteca Musical',
    accion: `Subió archivo "${created.nombre}" (${created.categoria})`,
    tipo: 'exito',
  });

  return mapLibraryItem(created);
}

export async function updateLibraryItem(
  id: string,
  data: Parameters<typeof createLibraryItem>[0],
  actor: { id: string; nombre: string }
) {
  const existing = await prisma.musicLibraryItem.findUnique({ where: { id } });
  if (!existing) throw notFound('Archivo musical no encontrado.');

  const updated = await prisma.musicLibraryItem.update({
    where: { id },
    data: {
      bandaId: data.bandaId,
      mediaFileId: data.mediaFileId ?? null,
      nombre: data.nombre,
      categoria: data.categoria,
      descripcion: data.descripcion,
      duracion: data.duracion,
      tonalidad: data.tonalidad,
      bpm: data.bpm,
      compas: data.compas,
      ...(data.fechaSubida ? { fechaSubida: new Date(data.fechaSubida) } : {}),
      instrumentoDestino: data.instrumentoDestino ?? null,
      arreglista: data.arreglista ?? null,
      synthPreset: data.synthPreset ?? null,
      audioDataUrl: data.audioDataUrl ?? null,
      pdfDataUrl: data.pdfDataUrl ?? null,
      notasPartitura: data.notasPartitura ? (data.notasPartitura as Prisma.InputJsonValue) : Prisma.JsonNull,
    },
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Biblioteca Musical',
    accion: `Actualizó archivo "${updated.nombre}" (${updated.categoria})`,
    tipo: 'exito',
  });

  return mapLibraryItem(updated);
}

export async function deleteLibraryItem(id: string, actor: { id: string; nombre: string }) {
  const existing = await prisma.musicLibraryItem.findUnique({ where: { id } });
  if (!existing) throw notFound('Archivo musical no encontrado.');

  await prisma.musicLibraryItem.delete({ where: { id } });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Biblioteca Musical',
    accion: `Eliminó archivo musical "${existing.nombre}"`,
    tipo: 'alerta',
  });
}

// -----------------------------------------------------------------------------
// COMPOSICIONES Y PARTITURAS
// -----------------------------------------------------------------------------
type FullCompositionRow = Prisma.CompositionGetPayload<{
  include: {
    compases: true;
    pentagramas: { include: { notas: true } };
  };
}>;

function mapComposition(c: FullCompositionRow) {
  return {
    id: c.id,
    bandaId: c.bandaId,
    titulo: c.titulo,
    subtitulo: c.subtitulo,
    compositor: c.compositor,
    arreglista: c.arreglista,
    descripcion: c.descripcion,
    observaciones: c.observaciones,
    genero: c.genero,
    dificultad: c.dificultad,
    carpeta: c.carpeta,
    fechaCreacion: toIsoDateOnly(c.fechaCreacion),
    actualizadoEn: c.actualizadoEn.toLocaleString('es-ES'),
    autor: c.autorNombre,
    tonalidadConcierto: c.tonalidadConcierto,
    indicacionCompas: c.indicacionCompas,
    bpm: c.bpm,
    anacrusaPulsos: c.anacrusaPulsos,
    compases: [...c.compases]
      .sort((a, b) => a.numeroCompas - b.numeroCompas)
      .map((m) => ({
        numero: m.numeroCompas,
        ...(m.indicacionCompas ? { indicacionCompas: m.indicacionCompas } : {}),
        ...(m.armaduraConcierto !== null ? { armaduraConcierto: m.armaduraConcierto } : {}),
        barraInicio: m.barraInicio,
        barraFin: m.barraFin,
        navegacion: m.navegacion,
        ...(m.tempoCambio !== null ? { tempoCambio: m.tempoCambio } : {}),
        ...(m.textoExpresion ? { textoExpresion: m.textoExpresion } : {}),
      })),
    pentagramas: [...c.pentagramas]
      .sort((a, b) => a.orden - b.orden)
      .map((s) => {
        const notasPorCompas: Record<number, unknown[]> = {};
        for (const n of s.notas) {
          if (!notasPorCompas[n.numeroCompas]) notasPorCompas[n.numeroCompas] = [];
          notasPorCompas[n.numeroCompas].push({
            id: n.id,
            pulsoInicio: n.pulsoInicio,
            duracion: n.duracion,
            esSilencio: n.esSilencio,
            midiConcierto: n.midiConcierto,
            alteracionExplicita: n.alteracionExplicita,
            puntillo: n.puntillo,
            ligadura: n.ligadura,
            tresillo: n.tresillo,
            ...(n.dinamica ? { dinamica: n.dinamica } : {}),
            articulacion: n.articulacion,
            ...(n.expresion ? { expresion: n.expresion } : {}),
          });
        }
        return {
          id: s.id,
          instrumentoId: s.instrumentoCatalogoId ?? 'personalizado',
          nombreMostrar: s.nombreMostrar,
          abreviatura: s.abreviatura,
          clave: s.clave,
          semitonosTransposicion: s.semitonosTransposicion,
          esPercusion: s.esPercusion,
          timbre: s.timbre,
          midiProgram: s.midiProgram,
          volumen: s.volumen,
          mute: s.mute,
          solo: s.solo,
          notasPorCompas,
        };
      }),
  };
}

export async function listInstrumentCatalog() {
  return prisma.instrumentCatalog.findMany({ orderBy: { nombre: 'asc' } });
}

export async function listCompositions(bandaId?: string) {
  const rows = await prisma.composition.findMany({
    where: bandaId ? { bandaId } : undefined,
    include: {
      compases: { orderBy: { numeroCompas: 'asc' } },
      pentagramas: {
        orderBy: { orden: 'asc' },
        include: { notas: { orderBy: [{ numeroCompas: 'asc' }, { pulsoInicio: 'asc' }] } },
      },
    },
    orderBy: { actualizadoEn: 'desc' },
  });
  return rows.map(mapComposition);
}

interface CompositionPayload {
  bandaId: string;
  titulo: string;
  subtitulo: string;
  compositor: string;
  arreglista: string;
  descripcion: string;
  observaciones: string;
  genero: string;
  dificultad: string;
  carpeta: string;
  tonalidadConcierto: number;
  indicacionCompas: string;
  bpm: number;
  anacrusaPulsos?: number;
  autor: string;
  compases: Array<{
    numero: number;
    indicacionCompas?: string;
    armaduraConcierto?: number;
    barraInicio?: string;
    barraFin?: string;
    navegacion?: string;
    tempoCambio?: number;
    textoExpresion?: string;
  }>;
  pentagramas: Array<{
    instrumentoId?: string;
    nombreMostrar: string;
    abreviatura: string;
    clave: string;
    semitonosTransposicion: number;
    esPercusion: boolean;
    timbre: string;
    midiProgram: number;
    volumen: number;
    mute: boolean;
    solo: boolean;
    notasPorCompas: Record<
      string,
      Array<{
        pulsoInicio: number;
        duracion: string;
        esSilencio: boolean;
        midiConcierto: number;
        alteracionExplicita?: string;
        puntillo?: boolean;
        ligadura?: boolean;
        tresillo?: boolean;
        dinamica?: string;
        articulacion?: string;
        expresion?: string;
      }>
    >;
  }>;
}

async function replaceCompositionChildren(
  tx: Prisma.TransactionClient,
  composicionId: string,
  data: CompositionPayload
) {
  await tx.compositionMeasure.deleteMany({ where: { composicionId } });
  await tx.compositionStaff.deleteMany({ where: { composicionId } });

  if (data.compases.length > 0) {
    await tx.compositionMeasure.createMany({
      data: data.compases.map((m) => ({
        composicionId,
        numeroCompas: m.numero,
        indicacionCompas: m.indicacionCompas ?? null,
        armaduraConcierto: m.armaduraConcierto ?? null,
        barraInicio: m.barraInicio ?? 'simple',
        barraFin: m.barraFin ?? 'simple',
        navegacion: m.navegacion ?? 'ninguno',
        tempoCambio: m.tempoCambio ?? null,
        textoExpresion: m.textoExpresion ?? null,
      })),
    });
  }

  const catalogIds = new Set(
    (await tx.instrumentCatalog.findMany({ select: { id: true } })).map((i) => i.id)
  );

  for (let idx = 0; idx < data.pentagramas.length; idx++) {
    const p = data.pentagramas[idx];
    const catId = p.instrumentoId && catalogIds.has(p.instrumentoId) ? p.instrumentoId : null;
    const staff = await tx.compositionStaff.create({
      data: {
        composicionId,
        instrumentoCatalogoId: catId,
        nombreMostrar: p.nombreMostrar,
        abreviatura: p.abreviatura,
        orden: idx + 1,
        clave: p.clave,
        semitonosTransposicion: p.semitonosTransposicion,
        esPercusion: p.esPercusion,
        timbre: p.timbre,
        midiProgram: p.midiProgram,
        volumen: p.volumen,
        mute: p.mute,
        solo: p.solo,
      },
    });

    const notesToCreate: Prisma.ScoreNoteEventCreateManyInput[] = [];
    for (const [measureKey, notes] of Object.entries(p.notasPorCompas || {})) {
      const numCompas = Number(measureKey);
      if (!Number.isFinite(numCompas)) continue;
      for (const n of notes) {
        notesToCreate.push({
          pentagramaId: staff.id,
          numeroCompas: numCompas,
          pulsoInicio: n.pulsoInicio,
          duracion: n.duracion,
          esSilencio: n.esSilencio,
          midiConcierto: n.midiConcierto,
          alteracionExplicita: n.alteracionExplicita ?? 'ninguna',
          puntillo: Boolean(n.puntillo),
          ligadura: Boolean(n.ligadura),
          tresillo: Boolean(n.tresillo),
          dinamica: n.dinamica ?? null,
          articulacion: n.articulacion ?? 'ninguna',
          expresion: n.expresion ?? null,
        });
      }
    }

    if (notesToCreate.length > 0) {
      await tx.scoreNoteEvent.createMany({ data: notesToCreate });
    }
  }
}

export async function createComposition(
  data: CompositionPayload,
  actor: { id: string; nombre: string }
) {
  const full = await prisma.$transaction(async (tx) => {
    const comp = await tx.composition.create({
      data: {
        bandaId: data.bandaId,
        titulo: data.titulo,
        subtitulo: data.subtitulo,
        compositor: data.compositor,
        arreglista: data.arreglista,
        descripcion: data.descripcion,
        observaciones: data.observaciones,
        genero: data.genero,
        dificultad: data.dificultad,
        carpeta: data.carpeta,
        tonalidadConcierto: data.tonalidadConcierto,
        indicacionCompas: data.indicacionCompas,
        bpm: data.bpm,
        anacrusaPulsos: data.anacrusaPulsos ?? 0,
        autorNombre: data.autor || actor.nombre,
        autorId: actor.id,
      },
    });

    await replaceCompositionChildren(tx, comp.id, data);

    return tx.composition.findUniqueOrThrow({
      where: { id: comp.id },
      include: {
        compases: true,
        pentagramas: { include: { notas: true } },
      },
    });
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Creación de Partituras',
    accion: `Creó partitura "${full.titulo}" (${full.pentagramas.length} instrumentos, ${full.compases.length} compases)`,
    tipo: 'exito',
  });

  return mapComposition(full);
}

export async function updateComposition(
  id: string,
  data: CompositionPayload,
  actor: { id: string; nombre: string },
  silent = false
) {
  const existing = await prisma.composition.findUnique({ where: { id } });
  if (!existing) throw notFound('Composición no encontrada.');

  const full = await prisma.$transaction(async (tx) => {
    await tx.composition.update({
      where: { id },
      data: {
        bandaId: data.bandaId,
        titulo: data.titulo,
        subtitulo: data.subtitulo,
        compositor: data.compositor,
        arreglista: data.arreglista,
        descripcion: data.descripcion,
        observaciones: data.observaciones,
        genero: data.genero,
        dificultad: data.dificultad,
        carpeta: data.carpeta,
        tonalidadConcierto: data.tonalidadConcierto,
        indicacionCompas: data.indicacionCompas,
        bpm: data.bpm,
        anacrusaPulsos: data.anacrusaPulsos ?? 0,
      },
    });

    await replaceCompositionChildren(tx, id, data);

    return tx.composition.findUniqueOrThrow({
      where: { id },
      include: {
        compases: true,
        pentagramas: { include: { notas: true } },
      },
    });
  });

  if (!silent) {
    await recordActivity({
      usuarioId: actor.id,
      usuarioNombre: actor.nombre,
      modulo: 'Creación de Partituras',
      accion: `Guardó partitura "${full.titulo}" (${full.pentagramas.length} instrumentos, ${full.compases.length} compases)`,
      tipo: 'exito',
    });
  }

  return mapComposition(full);
}

export async function duplicateComposition(id: string, actor: { id: string; nombre: string }) {
  const orig = await prisma.composition.findUnique({
    where: { id },
    include: {
      compases: true,
      pentagramas: { include: { notas: true } },
    },
  });
  if (!orig) throw notFound('Composición no encontrada.');

  const mapped = mapComposition(orig);
  return createComposition(
    {
      ...mapped,
      titulo: `${mapped.titulo} (Copia)`,
      notasPorCompas: undefined as never,
      compases: mapped.compases,
      pentagramas: mapped.pentagramas.map((p) => ({
        ...p,
        notasPorCompas: Object.fromEntries(
          Object.entries(p.notasPorCompas).map(([k, v]) => [String(k), v as never])
        ),
      })),
    } as CompositionPayload,
    actor
  );
}

export async function deleteComposition(id: string, actor: { id: string; nombre: string }) {
  const existing = await prisma.composition.findUnique({ where: { id } });
  if (!existing) throw notFound('Composición no encontrada.');

  await prisma.composition.delete({ where: { id } });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Creación de Partituras',
    accion: `Eliminó la partitura "${existing.titulo}"`,
    tipo: 'alerta',
  });
}

export async function listCompositionIoLogs(composicionId: string) {
  return prisma.scoreFileLog.findMany({
    where: { composicionId },
    orderBy: { creadoEn: 'desc' },
    take: 50,
  });
}

export async function logCompositionIo(
  composicionId: string,
  payload: { operacion: string; formato: string; nombreArchivo: string },
  actor: { id: string; nombre: string }
) {
  const comp = await prisma.composition.findUnique({ where: { id: composicionId } });
  if (!comp) throw notFound('Composición no encontrada.');

  const created = await prisma.scoreFileLog.create({
    data: {
      composicionId,
      operacion: payload.operacion,
      formato: payload.formato,
      nombreArchivo: payload.nombreArchivo,
      usuarioId: actor.id,
    },
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Creación de Partituras',
    accion: `${payload.operacion} ${payload.formato}: "${payload.nombreArchivo}"`,
    tipo: 'info',
  });

  return created;
}

// -----------------------------------------------------------------------------
// COREOGRAFÍAS, ESCENAS Y POSICIONES
// -----------------------------------------------------------------------------
type FullChoreographyRow = Prisma.ChoreographyGetPayload<{
  include: {
    escenas: { include: { posiciones: true } };
  };
}>;

function mapChoreography(c: FullChoreographyRow) {
  return {
    id: c.id,
    bandaId: c.bandaId,
    nombre: c.nombre,
    descripcion: c.descripcion,
    tipoCampo: c.tipoCampo,
    anchoPersonalizado: c.anchoPersonalizado,
    altoPersonalizado: c.altoPersonalizado,
    bpm: c.bpm,
    compas: c.compas,
    ...(c.repertorioId ? { repertorioId: c.repertorioId } : {}),
    ...(c.composicionId ? { composicionId: c.composicionId } : {}),
    ...(c.musicaTitulo ? { musicaTitulo: c.musicaTitulo } : {}),
    actualizadoEn: c.actualizadoEn.toLocaleString('es-ES'),
    autor: c.autorNombre,
    escenas: [...c.escenas]
      .sort((a, b) => a.orden - b.orden)
      .map((s) => ({
        id: s.id,
        orden: s.orden,
        nombre: s.nombre,
        conteos: s.conteos,
        compasInicio: s.compasInicio,
        compasFin: s.compasFin,
        formacion: s.formacion,
        notas: s.notas,
        posiciones: s.posiciones.map((p) => ({
          integranteId: p.integranteId,
          ...(p.estudianteId ? { estudianteId: p.estudianteId } : {}),
          numero: p.numero,
          nombre: p.nombre,
          instrumento: p.instrumento,
          seccion: p.seccion,
          color: p.color,
          x: p.x,
          y: p.y,
          orientacion: p.orientacion,
          trayectoriaTipo: p.trayectoriaTipo,
          curvatura: p.curvatura,
        })),
      })),
  };
}

export async function listChoreographies(bandaId?: string) {
  const rows = await prisma.choreography.findMany({
    where: bandaId ? { bandaId } : undefined,
    include: {
      escenas: {
        orderBy: { orden: 'asc' },
        include: { posiciones: true },
      },
    },
    orderBy: { actualizadoEn: 'desc' },
  });
  return rows.map(mapChoreography);
}

interface ChoreographyPayload {
  bandaId: string;
  nombre: string;
  descripcion: string;
  tipoCampo: string;
  anchoPersonalizado: number;
  altoPersonalizado: number;
  bpm: number;
  compas: string;
  repertorioId?: string | null;
  composicionId?: string | null;
  musicaTitulo?: string | null;
  autor: string;
  escenas: Array<{
    orden: number;
    nombre: string;
    conteos: number;
    compasInicio: number;
    compasFin: number;
    formacion: string;
    notas: string;
    posiciones: Array<{
      integranteId: string;
      estudianteId?: string | null;
      numero: string;
      nombre: string;
      instrumento: string;
      seccion: string;
      color: string;
      x: number;
      y: number;
      orientacion: number;
      trayectoriaTipo?: string;
      curvatura?: number;
    }>;
  }>;
}

async function replaceChoreographyScenes(
  tx: Prisma.TransactionClient,
  coreografiaId: string,
  escenas: ChoreographyPayload['escenas']
) {
  await tx.choreographyScene.deleteMany({ where: { coreografiaId } });

  const studentIds = new Set(
    (await tx.student.findMany({ select: { id: true } })).map((s) => s.id)
  );

  for (const s of escenas) {
    const scene = await tx.choreographyScene.create({
      data: {
        coreografiaId,
        orden: s.orden,
        nombre: s.nombre,
        conteos: s.conteos,
        compasInicio: s.compasInicio,
        compasFin: s.compasFin,
        formacion: s.formacion,
        notas: s.notas,
      },
    });

    if (s.posiciones.length > 0) {
      await tx.performerPosition.createMany({
        data: s.posiciones.map((p) => ({
          escenaId: scene.id,
          integranteId: p.integranteId,
          estudianteId: p.estudianteId && studentIds.has(p.estudianteId) ? p.estudianteId : null,
          numero: p.numero,
          nombre: p.nombre,
          instrumento: p.instrumento,
          seccion: p.seccion,
          color: p.color,
          x: p.x,
          y: p.y,
          orientacion: p.orientacion,
          trayectoriaTipo: p.trayectoriaTipo ?? 'recta',
          curvatura: p.curvatura ?? 0,
        })),
      });
    }
  }
}

export async function createChoreography(
  data: ChoreographyPayload,
  actor: { id: string; nombre: string }
) {
  const full = await prisma.$transaction(async (tx) => {
    const created = await tx.choreography.create({
      data: {
        bandaId: data.bandaId,
        nombre: data.nombre,
        descripcion: data.descripcion,
        tipoCampo: data.tipoCampo,
        anchoPersonalizado: data.anchoPersonalizado,
        altoPersonalizado: data.altoPersonalizado,
        bpm: data.bpm,
        compas: data.compas,
        repertorioId: data.repertorioId ?? null,
        composicionId: data.composicionId ?? null,
        musicaTitulo: data.musicaTitulo ?? null,
        autorNombre: data.autor || actor.nombre,
        autorId: actor.id,
      },
    });

    await replaceChoreographyScenes(tx, created.id, data.escenas);

    return tx.choreography.findUniqueOrThrow({
      where: { id: created.id },
      include: { escenas: { include: { posiciones: true } } },
    });
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Coreografías',
    accion: `Guardó proyecto de coreografía "${full.nombre}" (${full.escenas.length} escenas)`,
    tipo: 'exito',
  });

  return mapChoreography(full);
}

export async function updateChoreography(
  id: string,
  data: ChoreographyPayload,
  actor: { id: string; nombre: string }
) {
  const existing = await prisma.choreography.findUnique({ where: { id } });
  if (!existing) throw notFound('Coreografía no encontrada.');

  const full = await prisma.$transaction(async (tx) => {
    await tx.choreography.update({
      where: { id },
      data: {
        bandaId: data.bandaId,
        nombre: data.nombre,
        descripcion: data.descripcion,
        tipoCampo: data.tipoCampo,
        anchoPersonalizado: data.anchoPersonalizado,
        altoPersonalizado: data.altoPersonalizado,
        bpm: data.bpm,
        compas: data.compas,
        repertorioId: data.repertorioId ?? null,
        composicionId: data.composicionId ?? null,
        musicaTitulo: data.musicaTitulo ?? null,
      },
    });

    await replaceChoreographyScenes(tx, id, data.escenas);

    return tx.choreography.findUniqueOrThrow({
      where: { id },
      include: { escenas: { include: { posiciones: true } } },
    });
  });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Coreografías',
    accion: `Guardó proyecto de coreografía "${full.nombre}" (${full.escenas.length} escenas)`,
    tipo: 'exito',
  });

  return mapChoreography(full);
}

export async function duplicateChoreography(id: string, actor: { id: string; nombre: string }) {
  const orig = await prisma.choreography.findUnique({
    where: { id },
    include: { escenas: { include: { posiciones: true } } },
  });
  if (!orig) throw notFound('Coreografía no encontrada.');

  const mapped = mapChoreography(orig);
  return createChoreography(
    {
      ...mapped,
      nombre: `${mapped.nombre} (Copia)`,
    },
    actor
  );
}

export async function deleteChoreography(id: string, actor: { id: string; nombre: string }) {
  const existing = await prisma.choreography.findUnique({ where: { id } });
  if (!existing) throw notFound('Coreografía no encontrada.');

  await prisma.choreography.delete({ where: { id } });

  await recordActivity({
    usuarioId: actor.id,
    usuarioNombre: actor.nombre,
    modulo: 'Coreografías',
    accion: `Eliminó la coreografía "${existing.nombre}"`,
    tipo: 'alerta',
  });
}
