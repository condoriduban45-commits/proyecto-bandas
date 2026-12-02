import { z } from 'zod';

export const libraryItemSchema = z.object({
  bandaId: z.string().uuid(),
  mediaFileId: z.string().uuid().nullable().optional(),
  nombre: z.string().trim().min(2).max(160),
  categoria: z.enum([
    'MP3',
    'Audio de Referencia',
    'Pista Musical',
    'Partitura PDF',
    'Archivo MIDI',
    'Arreglo Musical',
    'Video de Referencia',
  ]),
  descripcion: z.string().optional().default(''),
  duracion: z.string().max(20).optional().default('02:30'),
  tonalidad: z.string().max(50).optional().default(''),
  bpm: z.coerce.number().int().min(30).max(280).default(120),
  compas: z.string().max(15).optional().default('4/4'),
  fechaSubida: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  instrumentoDestino: z.string().max(80).optional(),
  arreglista: z.string().max(120).optional(),
  synthPreset: z
    .enum(['imperial_fanfare', 'andean_march', 'cadence_percussion', 'lyrical_brass', 'victory_finale'])
    .optional(),
  audioDataUrl: z.string().optional(),
  pdfDataUrl: z.string().optional(),
  notasPartitura: z.array(z.any()).optional(),
});

const noteEventSchema = z.object({
  id: z.string().optional(),
  pulsoInicio: z.coerce.number().min(0),
  duracion: z.enum(['redonda', 'blanca', 'negra', 'corchea', 'semicorchea', 'fusa', 'semifusa']),
  esSilencio: z.boolean().default(false),
  midiConcierto: z.coerce.number().int().min(0).max(127),
  alteracionExplicita: z.enum(['ninguna', 'sostenido', 'bemol', 'becuadro']).optional().default('ninguna'),
  puntillo: z.boolean().optional().default(false),
  ligadura: z.boolean().optional().default(false),
  tresillo: z.boolean().optional().default(false),
  dinamica: z.string().max(10).optional(),
  articulacion: z.string().max(25).optional().default('ninguna'),
  expresion: z.string().max(80).optional(),
});

export const compositionSchema = z.object({
  bandaId: z.string().uuid(),
  titulo: z.string().trim().min(1).max(180),
  subtitulo: z.string().max(180).optional().default(''),
  compositor: z.string().trim().min(1).max(140),
  arreglista: z.string().max(140).optional().default(''),
  descripcion: z.string().optional().default(''),
  observaciones: z.string().optional().default(''),
  genero: z.string().max(80).optional().default('Fanfarria de Apertura'),
  dificultad: z.string().max(60).optional().default('Grado 3 (Intermedio)'),
  carpeta: z.string().max(120).optional().default('Repertorio General'),
  tonalidadConcierto: z.coerce.number().int().min(-7).max(7).default(-2),
  indicacionCompas: z.string().max(15).default('4/4'),
  bpm: z.coerce.number().int().min(30).max(260).default(120),
  anacrusaPulsos: z.coerce.number().min(0).max(16).optional().default(0),
  autor: z.string().max(120).optional().default(''),
  compases: z
    .array(
      z.object({
        numero: z.coerce.number().int().min(1),
        indicacionCompas: z.string().max(15).optional(),
        armaduraConcierto: z.coerce.number().int().min(-7).max(7).optional(),
        barraInicio: z.string().max(30).optional().default('simple'),
        barraFin: z.string().max(30).optional().default('simple'),
        navegacion: z.string().max(30).optional().default('ninguno'),
        tempoCambio: z.coerce.number().int().optional(),
        textoExpresion: z.string().max(120).optional(),
      })
    )
    .default([]),
  pentagramas: z
    .array(
      z.object({
        id: z.string().optional(),
        instrumentoId: z.string().max(60).optional(),
        nombreMostrar: z.string().max(120),
        abreviatura: z.string().max(20),
        clave: z.enum(['sol', 'fa', 'do', 'percusion']).default('sol'),
        semitonosTransposicion: z.coerce.number().int().min(-36).max(36).default(0),
        esPercusion: z.boolean().default(false),
        timbre: z.string().max(40).default('brass_high'),
        midiProgram: z.coerce.number().int().min(0).max(127).default(56),
        volumen: z.coerce.number().int().min(0).max(100).default(90),
        mute: z.boolean().default(false),
        solo: z.boolean().default(false),
        notasPorCompas: z.record(z.string(), z.array(noteEventSchema)).default({}),
      })
    )
    .default([]),
});

export const scoreIoLogSchema = z.object({
  operacion: z.enum(['Importación', 'Exportación']),
  formato: z.enum(['PDF', 'MIDI', 'MusicXML', 'PNG', 'MARCHCORE']),
  nombreArchivo: z.string().trim().min(1).max(180),
});

export const choreographySchema = z.object({
  bandaId: z.string().uuid(),
  nombre: z.string().trim().min(2).max(160),
  descripcion: z.string().optional().default(''),
  tipoCampo: z.enum(['futbol', 'cancha', 'desfile', 'personalizado']).default('futbol'),
  anchoPersonalizado: z.coerce.number().positive().default(100),
  altoPersonalizado: z.coerce.number().positive().default(53.33),
  bpm: z.coerce.number().int().min(30).max(260).default(120),
  compas: z.string().max(15).default('4/4'),
  repertorioId: z.string().uuid().nullable().optional(),
  composicionId: z.string().uuid().nullable().optional(),
  musicaTitulo: z.string().max(180).nullable().optional(),
  autor: z.string().max(120).optional().default(''),
  escenas: z
    .array(
      z.object({
        id: z.string().optional(),
        orden: z.coerce.number().int().min(1),
        nombre: z.string().max(120),
        conteos: z.coerce.number().int().min(1).default(16),
        compasInicio: z.coerce.number().int().min(1).default(1),
        compasFin: z.coerce.number().int().min(1).default(4),
        formacion: z.string().max(60).default('personalizada'),
        notas: z.string().optional().default(''),
        posiciones: z
          .array(
            z.object({
              integranteId: z.string().max(60),
              estudianteId: z.string().uuid().nullable().optional(),
              numero: z.string().max(20),
              nombre: z.string().max(120),
              instrumento: z.string().max(80),
              seccion: z.string().max(60),
              color: z.string().max(20),
              x: z.coerce.number().min(0).max(100),
              y: z.coerce.number().min(0).max(100),
              orientacion: z.coerce.number().min(0).max(360).default(180),
              trayectoriaTipo: z.enum(['recta', 'curva_horario', 'curva_antihorario']).optional().default('recta'),
              curvatura: z.coerce.number().min(-30).max(30).optional().default(0),
            })
          )
          .default([]),
      })
    )
    .default([]),
});
