import { z } from 'zod';
import { validateDescriptiveText, validateFullName } from '../utils/validationRules.js';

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
  numeroIntegrante: z.string().trim().min(1, 'El código de integrante es obligatorio.').max(20),
  nombreCompleto: z.string().transform((val, ctx) => {
    const res = validateFullName(val);
    if (!res.valid) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: res.error || 'Nombre y apellido inválidos.' });
      return z.NEVER;
    }
    return res.normalized;
  }),
  fotografia: z.string().max(3_000_000).optional().default(''),
  edad: z.coerce.number().int().min(6).max(35),
  curso: z.string().transform((val, ctx) => {
    const res = validateDescriptiveText(val, 'Curso / grado', 2, 60);
    if (!res.valid) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: res.error || 'Curso inválido.' });
      return z.NEVER;
    }
    return res.normalized;
  }),
  instrumento: z.string().transform((val, ctx) => {
    const res = validateDescriptiveText(val, 'Instrumento', 2, 80);
    if (!res.valid) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: res.error || 'Instrumento inválido.' });
      return z.NEVER;
    }
    return res.normalized;
  }),
  seccion: z.enum(SECCIONES_BANDA),
  fechaIngreso: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha esperado: YYYY-MM-DD'),
  observaciones: z.string().optional().default(''),
  estado: z.enum(['Activo', 'Inactivo']).default('Activo'),
});
