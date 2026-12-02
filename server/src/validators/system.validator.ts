import { z } from 'zod';

export const adminCreateUserSchema = z.object({
  nombre: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  password: z.string().min(6).max(100),
  rol: z.enum(['Administrador', 'Instructor', 'Asistente']),
  cargo: z.string().max(100).optional().default(''),
  institucion: z.string().max(160).optional().default(''),
  telefono: z.string().max(40).optional().default(''),
  avatar: z.string().max(2_000_000).optional().default('MB'),
  biografia: z.string().max(1000).optional().default(''),
  especialidad: z.string().max(120).optional(),
  activo: z.boolean().optional().default(true),
});

export const adminUpdateUserSchema = adminCreateUserSchema.partial().extend({
  password: z.string().min(6).max(100).optional(),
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
