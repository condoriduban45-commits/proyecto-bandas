import { z } from 'zod';

export const bandSchema = z.object({
  nombre: z.string().trim().min(2).max(150),
  institucion: z.string().trim().min(2).max(180),
  logotipo: z.string().max(100).optional().default('🎺'),
  ubicacion: z.string().trim().min(2).max(150),
  fechaCreacion: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha esperado: YYYY-MM-DD'),
  descripcion: z.string().optional().default(''),
  instructorResponsable: z.string().trim().min(2).max(120),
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
