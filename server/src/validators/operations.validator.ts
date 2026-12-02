import { z } from 'zod';

export const rehearsalSchema = z.object({
  bandaId: z.string().uuid(),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  horaInicio: z.string().trim().min(1).max(10),
  horaFin: z.string().trim().min(1).max(10),
  lugar: z.string().trim().min(2).max(150),
  seccion: z.string().trim().min(1).max(80).default('Banda Completa'),
  objetivo: z.string().trim().min(2),
  actividades: z
    .array(
      z.object({
        id: z.string(),
        hora: z.string(),
        titulo: z.string(),
        duracionMin: z.coerce.number().int().min(1),
        completada: z.boolean(),
      })
    )
    .default([]),
  observaciones: z.string().optional().default(''),
  asistencias: z
    .array(
      z.object({
        estudianteId: z.string().uuid(),
        estado: z.enum(['Presente', 'Ausente', 'Retraso', 'Justificado']),
        nota: z.string().optional().default(''),
      })
    )
    .optional(),
});

export const attendanceBatchSchema = z.object({
  asistencias: z.array(
    z.object({
      estudianteId: z.string().uuid(),
      estado: z.enum(['Presente', 'Ausente', 'Retraso', 'Justificado']),
      nota: z.string().optional().default(''),
    })
  ),
});

export const eventSchema = z.object({
  bandaId: z.string().uuid(),
  nombre: z.string().trim().min(2).max(160),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  hora: z.string().trim().min(1).max(10),
  ubicacion: z.string().trim().min(2).max(160),
  institucionOrganizadora: z.string().trim().min(2).max(160),
  programaMusical: z.array(z.string()).default([]),
  ordenPresentacion: z.string().max(80).optional().default(''),
  integrantesParticipantes: z.coerce.number().int().min(1).max(1000).default(50),
  uniformesNecesarios: z.string().trim().min(1).max(180),
  instrumentosNecesarios: z.string().trim().min(1),
  estado: z.enum(['Confirmado', 'En Planificación', 'Completado']).default('Confirmado'),
  observaciones: z.string().optional().default(''),
});

export const repertoireSchema = z.object({
  bandaId: z.string().uuid(),
  titulo: z.string().trim().min(2).max(160),
  compositor: z.string().trim().min(2).max(140),
  tonalidad: z.string().trim().min(1).max(50),
  bpm: z.coerce.number().int().min(30).max(280).default(120),
  compas: z.string().trim().min(1).max(15).default('4/4'),
  duracion: z.string().trim().min(1).max(20),
  partituraId: z.string().uuid().or(z.literal('')).optional().default(''),
  audioId: z.string().uuid().or(z.literal('')).optional().default(''),
  coreografiaId: z.string().uuid().or(z.literal('')).optional().default(''),
  eventoAsignadoId: z.string().uuid().or(z.literal('')).optional().default(''),
  solosYSecciones: z
    .array(
      z.object({
        id: z.string(),
        compases: z.string(),
        seccionOInstrumento: z.string(),
        solista: z.string(),
        indicacion: z.string(),
      })
    )
    .default([]),
  observaciones: z.string().optional().default(''),
});
