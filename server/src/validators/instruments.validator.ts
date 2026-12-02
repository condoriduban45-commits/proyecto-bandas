import { z } from 'zod';

export const TIPOS_INSTRUMENTO = [
  'Viento Metal',
  'Viento Madera',
  'Percusión de Marcha',
  'Percusión Sinfónica',
  'Guardia / Accesorios',
] as const;

export const instrumentSchema = z.object({
  bandaId: z.string().uuid(),
  nombre: z.string().trim().min(2).max(100),
  tipo: z.enum(TIPOS_INSTRUMENTO),
  marca: z.string().trim().min(1).max(80),
  modelo: z.string().trim().min(1).max(80),
  numeroSerie: z.string().trim().min(1).max(80),
  estado: z.enum(['Disponible', 'Prestado', 'En Mantenimiento', 'Dañado']).default('Disponible'),
  responsableId: z.string().uuid().or(z.literal('')).optional().default(''),
  responsableNombre: z.string().max(150).optional().default('En Almacén Central'),
  fechaAsignacion: z.string().optional().default(''),
  observaciones: z.string().optional().default(''),
});

export const instrumentLoanSchema = z.object({
  estudianteId: z.string().uuid(),
  fechaAsignacion: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  estadoEntrega: z.string().trim().min(1).max(60).optional().default('Óptimo'),
  observaciones: z.string().optional().default(''),
});

export const instrumentReturnSchema = z.object({
  fechaDevolucion: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  estadoDevolucion: z.string().trim().min(1).max(60).optional().default('Óptimo'),
  estadoInstrumentoFinal: z
    .enum(['Disponible', 'En Mantenimiento', 'Dañado'])
    .optional()
    .default('Disponible'),
  observaciones: z.string().optional().default(''),
});
