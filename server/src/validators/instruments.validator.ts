import { z } from 'zod';
import { validateDescriptiveText } from '../utils/validationRules.js';

export const TIPOS_INSTRUMENTO = [
  'Viento Metal',
  'Viento Madera',
  'Percusión de Marcha',
  'Percusión Sinfónica',
  'Guardia / Accesorios',
] as const;

const nullableTrimmed = (max: number) =>
  z
    .string()
    .max(max)
    .nullable()
    .optional()
    .transform((v) => {
      if (v === null || v === undefined) return null;
      const t = v.trim();
      return t.length > 0 ? t : null;
    });

export const instrumentSchema = z.object({
  bandaId: z.string().uuid(),
  nombre: z.string().transform((val, ctx) => {
    const res = validateDescriptiveText(val, 'Nombre del instrumento', 2, 100);
    if (!res.valid) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: res.error || 'Nombre de instrumento inválido.' });
      return z.NEVER;
    }
    return res.normalized;
  }),
  tipo: z.enum(TIPOS_INSTRUMENTO),
  marca: z.string().transform((val, ctx) => {
    const res = validateDescriptiveText(val, 'Marca', 1, 80);
    if (!res.valid) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: res.error || 'Marca inválida.' });
      return z.NEVER;
    }
    return res.normalized;
  }),
  modelo: nullableTrimmed(80),
  numeroSerie: nullableTrimmed(80),
  estado: z.enum(['Disponible', 'Prestado', 'En Mantenimiento', 'Dañado']).default('Disponible'),
  cantidad: z.coerce.number().int().min(1).max(500).optional().default(1),
  ubicacion: z.string().trim().max(120).optional().default('Almacén Central'),
  fechaAdquisicion: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .or(z.literal(''))
    .nullable()
    .optional()
    .transform((v) => (v && v.trim() ? v.trim() : null)),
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
