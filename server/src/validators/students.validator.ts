import { z } from 'zod';

export const SECCIONES_BANDA = [
  'Viento Metal',
  'Viento Madera',
  'Batería / Percusión',
  'Ensamble Pit',
  'Guardia de Honor',
  'Bastoneras / Dirección',
] as const;

export const studentSchema = z.object({
  bandaId: z.string().uuid('bandaId debe ser un UUID válido.'),
  seccionId: z.string().uuid().nullable().optional(),
  numeroIntegrante: z.string().trim().min(1).max(20),
  nombreCompleto: z.string().trim().min(2).max(150),
  fotografia: z.string().max(3_000_000).optional().default(''),
  edad: z.coerce.number().int().min(6).max(35),
  curso: z.string().trim().min(1).max(60),
  instrumento: z.string().trim().min(1).max(80),
  seccion: z.enum(SECCIONES_BANDA),
  fechaIngreso: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha esperado: YYYY-MM-DD'),
  observaciones: z.string().optional().default(''),
  estado: z.enum(['Activo', 'Inactivo']).default('Activo'),
});
