import { z } from 'zod';
import { validateDescriptiveText, validateFullName } from '../utils/validationRules.js';

export const bandSchema = z.object({
  nombre: z.string().transform((val, ctx) => {
    const res = validateDescriptiveText(val, 'Nombre de la banda', 2, 150);
    if (!res.valid) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: res.error || 'Nombre de banda inválido.' });
      return z.NEVER;
    }
    return res.normalized;
  }),
  institucion: z.string().transform((val, ctx) => {
    const res = validateDescriptiveText(val, 'Institución', 2, 180);
    if (!res.valid) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: res.error || 'Institución inválida.' });
      return z.NEVER;
    }
    return res.normalized;
  }),
  logotipo: z.string().max(100).optional().default('🎺'),
  ubicacion: z.string().transform((val, ctx) => {
    const res = validateDescriptiveText(val, 'Ubicación', 2, 150);
    if (!res.valid) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: res.error || 'Ubicación inválida.' });
      return z.NEVER;
    }
    return res.normalized;
  }),
  fechaCreacion: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha esperado: YYYY-MM-DD'),
  descripcion: z.string().optional().default(''),
  instructorResponsable: z.string().transform((val, ctx) => {
    const res = validateFullName(val);
    if (!res.valid) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: res.error || 'Instructor responsable inválido.' });
      return z.NEVER;
    }
    return res.normalized;
  }),
  instructorId: z.string().uuid().nullable().optional(),
  cantidadMeta: z.coerce.number().int().min(1).max(1000).default(60),
  estado: z.enum(['Activa', 'En Preparación', 'En Gira', 'Inactiva']).default('Activa'),
  colorDistintivo: z.string().max(20).optional().default('#38BDF8'),
});

export const bandInstructorAssignSchema = z.object({
  usuarioId: z.string().uuid(),
  seccionId: z.string().uuid().nullable().optional(),
  rolBanda: z.string().trim().min(2).max(80).default('Instructor de Sección'),
});

export const sectionSchema = z.object({
  codigo: z.string().trim().min(2).max(40),
  nombre: z.string().trim().min(2).max(80),
  colorHex: z.string().max(20).optional().default('#38BDF8'),
  orden: z.coerce.number().int().min(1).max(50).optional().default(1),
  descripcion: z.string().max(300).optional(),
});
