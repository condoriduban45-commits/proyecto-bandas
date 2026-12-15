import { BandStatus, EventStatus, InstrumentStatus } from '@prisma/client';

export const bandStatusToDb: Record<string, BandStatus> = {
  Activa: 'Activa',
  'En Preparación': 'EnPreparacion',
  'En Gira': 'EnGira',
  Inactiva: 'Inactiva',
};

export const bandStatusFromDb: Record<BandStatus, string> = {
  Activa: 'Activa',
  EnPreparacion: 'En Preparación',
  EnGira: 'En Gira',
  Inactiva: 'Inactiva',
};

export const instrumentStatusToDb: Record<string, InstrumentStatus> = {
  Disponible: 'Disponible',
  Prestado: 'Prestado',
  'En Mantenimiento': 'EnMantenimiento',
  Dañado: 'Danado',
};

export const instrumentStatusFromDb: Record<InstrumentStatus, string> = {
  Disponible: 'Disponible',
  Prestado: 'Prestado',
  EnMantenimiento: 'En Mantenimiento',
  Danado: 'Dañado',
};

export const eventStatusToDb: Record<string, EventStatus> = {
  Confirmado: 'Confirmado',
  'En Planificación': 'EnPlanificacion',
  Completado: 'Completado',
};

export const eventStatusFromDb: Record<EventStatus, string> = {
  Confirmado: 'Confirmado',
  EnPlanificacion: 'En Planificación',
  Completado: 'Completado',
};

export function toIsoDateOnly(d: Date | string | null | undefined): string {
  if (!d) return '';
  const date = typeof d === 'string' ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export interface SafeUserRow {
  id: string;
  nombre: string;
  nickname: string;
  email: string;
  cargo: string;
  institucion: string;
  telefono: string;
  avatarUrl: string;
  biografia: string;
  especialidad?: string | null;
  activo: boolean;
  ultimoAcceso: Date | null;
  creadoEn: Date;
  rol: {
    codigo: string;
    permisos: unknown;
  };
}

export function mapSafeUser(u: SafeUserRow) {
  return {
    id: u.id,
    nombre: u.nombre,
    nickname: u.nickname,
    email: u.email,
    rol: u.rol.codigo,
    cargo: u.cargo,
    institucion: u.institucion,
    telefono: u.telefono,
    avatar: u.avatarUrl,
    biografia: u.biografia,
    especialidad: u.especialidad ?? '',
    activo: u.activo,
    ultimoAcceso: u.ultimoAcceso ? u.ultimoAcceso.toLocaleString('es-ES') : 'Nunca',
    creadoEn: toIsoDateOnly(u.creadoEn),
  };
}
