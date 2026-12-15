import { z } from 'zod';
import {
  ValidationResult,
  validateCargo,
  validateDescriptiveText,
  validateEmail,
  validateFullName,
  validateNickname,
} from '../utils/validationRules.js';

function zodValidatedString(validator: (v: string) => ValidationResult) {
  return z
    .string()
    .transform((val, ctx) => {
      const res = validator(val);
      if (!res.valid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: res.error || 'Valor inválido.',
        });
        return z.NEVER;
      }
      return res.normalized;
    });
}

export const adminCreateUserSchema = z.object({
  nombre: zodValidatedString(validateFullName),
  nickname: zodValidatedString(validateNickname),
  email: zodValidatedString(validateEmail),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres.').max(100),
  rol: z.enum(['Administrador', 'Instructor', 'Asistente']),
  cargo: z
    .string()
    .optional()
    .default('Instructor de Vientos Metal')
    .transform((val, ctx) => {
      const res = validateCargo(val || 'Instructor de Vientos Metal');
      if (!res.valid) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: res.error || 'Cargo inválido.' });
        return z.NEVER;
      }
      return res.normalized;
    }),
  institucion: z
    .string()
    .optional()
    .default('Institución Educativa')
    .transform((val, ctx) => {
      const text = (val || '').trim();
      if (!text) return '';
      const res = validateDescriptiveText(text, 'Institución educativa', 3, 160);
      if (!res.valid) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: res.error || 'Institución inválida.' });
        return z.NEVER;
      }
      return res.normalized;
    }),
  telefono: z.string().trim().max(40).optional().default(''),
  avatar: z.string().max(2_000_000).optional().default('MB'),
  biografia: z.string().max(1000).optional().default(''),
  especialidad: z.string().max(120).optional(),
  activo: z.boolean().optional().default(true),
});

export const adminUpdateUserSchema = z.object({
  nombre: zodValidatedString(validateFullName).optional(),
  nickname: zodValidatedString(validateNickname).optional(),
  email: zodValidatedString(validateEmail).optional(),
  password: z
    .string()
    .optional()
    .transform((val, ctx) => {
      if (!val || !val.trim()) return undefined;
      if (val.length < 6 || val.length > 100) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'La contraseña debe tener entre 6 y 100 caracteres.',
        });
        return z.NEVER;
      }
      return val;
    }),
  rol: z.enum(['Administrador', 'Instructor', 'Asistente']).optional(),
  cargo: zodValidatedString(validateCargo).optional(),
  institucion: z
    .string()
    .optional()
    .transform((val, ctx) => {
      if (val === undefined) return undefined;
      const text = val.trim();
      if (!text) return '';
      const res = validateDescriptiveText(text, 'Institución educativa', 3, 160);
      if (!res.valid) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: res.error || 'Institución inválida.' });
        return z.NEVER;
      }
      return res.normalized;
    }),
  telefono: z.string().trim().max(40).optional(),
  avatar: z.string().max(2_000_000).optional(),
  biografia: z.string().max(1000).optional(),
  especialidad: z.string().max(120).optional(),
  activo: z.boolean().optional(),
});

export const rolePermissionPatchSchema = z.object({
  descripcion: z.string().optional(),
  crearBandas: z.boolean().optional(),
  eliminarBandas: z.boolean().optional(),
  gestionarEstudiantes: z.boolean().optional(),
  gestionarInstrumentos: z.boolean().optional(),
  subirBiblioteca: z.boolean().optional(),
  editarCoreografias: z.boolean().optional(),
  planificarEnsayos: z.boolean().optional(),
  tomarAsistencia: z.boolean().optional(),
  gestionarEventos: z.boolean().optional(),
  exportarReportes: z.boolean().optional(),
  crearBackups: z.boolean().optional(),
  restaurarBackups: z.boolean().optional(),
  administrarUsuarios: z.boolean().optional(),
});

export const systemConfigPatchSchema = z.object({
  unidadMedidaCampo: z.enum(['yardas', 'metros']).optional(),
  tamanoPasoEstandar: z.enum(['8-a-5', '6-a-5']).optional(),
  bpmPredeterminado: z.coerce.number().int().min(30).max(260).optional(),
  respaldoAutomatico: z.boolean().optional(),
  frecuenciaRespaldo: z.enum(['Diario', 'Semanal', 'Al cerrar sesión']).optional(),
  incluirMultimediaEnBackup: z.boolean().optional(),
  mostrarCoordenadasEnVivo: z.boolean().optional(),
  sonidoMetronomoSimulador: z.boolean().optional(),
  institucionPrincipal: z.string().max(180).optional(),
  cicloEscolar: z.string().max(60).optional(),
});

export const backupCreateSchema = z.object({
  nombre: z.string().trim().min(2).max(160).optional(),
  tipo: z.enum(['Manual', 'Automático', 'Pre-Restauración']).optional().default('Manual'),
});

export const backupRestorePayloadSchema = z.object({
  sourceName: z.string().trim().min(1).max(160).default('Archivo JSON'),
  snapshot: z.record(z.string(), z.any()),
});

export const reportCategoryParamSchema = z.object({
  category: z.enum([
    'estudiantes',
    'asistencia',
    'instrumentos',
    'ensayos',
    'presentaciones',
    'repertorios',
    'actividades',
  ]),
});
