import type {
  ArchivoMusical,
  AsignacionInstrumento,
  Banda,
  ConfiguracionSistema,
  Coreografia,
  DatabaseState,
  Ensayo,
  Estudiante,
  EventoPresentacion,
  Instrumento,
  RegistroAsistencia,
  RepertorioMusical,
  RespaldoSistema,
  RolePermissionMatrix,
  RoleType,
  User,
} from '../types';
import type { ComposicionMusical } from '../utils/musicTheoryEngine';

export const AUTH_TOKEN_KEY = 'mbm_auth_token_v1';

const RAW_API_BASE =
  (typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL?.trim()) ||
  '';

const API_BASE = RAW_API_BASE
  ? RAW_API_BASE.replace(/\/+$/, '').endsWith('/api/v1')
    ? RAW_API_BASE.replace(/\/+$/, '')
    : `${RAW_API_BASE.replace(/\/+$/, '')}/api/v1`
  : '/api/v1';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function getStoredToken(): string | null {
  try {
    return (
      window.localStorage.getItem(AUTH_TOKEN_KEY) ||
      window.sessionStorage.getItem(AUTH_TOKEN_KEY)
    );
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null, persist = false): void {
  try {
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
    window.sessionStorage.removeItem(AUTH_TOKEN_KEY);
    if (token) {
      if (persist) {
        window.localStorage.setItem(AUTH_TOKEN_KEY, token);
      } else {
        window.sessionStorage.setItem(AUTH_TOKEN_KEY, token);
      }
    }
  } catch {
    // Ignore in sandboxed / file:// contexts
  }
}

async function apiRequest<T>(
  path: string,
  options: RequestInit & { timeoutMs?: number } = {}
): Promise<T> {
  const { timeoutMs, headers: customHeaders, body, ...rest } = options;
  const headers = new Headers(customHeaders);
  const token = getStoredToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (body && !(body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const controller = new AbortController();
  const timer = timeoutMs ? window.setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...rest,
      headers,
      body,
      signal: controller.signal,
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : {};
    if (!res.ok || json.ok === false) {
      throw new ApiError(
        json.error || `Error HTTP ${res.status}`,
        res.status,
        json.code
      );
    }
    return json as T;
  } finally {
    if (timer) window.clearTimeout(timer);
  }
}

export async function checkBackendHealth(): Promise<{ online: boolean; dbConnected: boolean }> {
  if (typeof window !== 'undefined' && window.location.protocol === 'file:') {
    return { online: false, dbConnected: false };
  }
  const probeOnce = async (timeoutMs: number) => {
    const res = await apiRequest<{ ok: boolean; database?: string }>('/health', {
      timeoutMs,
    });
    return { online: true, dbConnected: Boolean(res.ok) };
  };

  try {
    return await probeOnce(8000);
  } catch (err) {
    if (err instanceof ApiError && err.status === 503) {
      return { online: true, dbConnected: false };
    }
    // Reintento breve por si Neon serverless estaba despertando (cold start)
    await new Promise((resolve) => window.setTimeout(resolve, 600));
    try {
      return await probeOnce(8000);
    } catch (retryErr) {
      if (retryErr instanceof ApiError && retryErr.status === 503) {
        return { online: true, dbConnected: false };
      }
      return { online: false, dbConnected: false };
    }
  }
}

export const authApi = {
  login: (email: string, password: string) =>
    apiRequest<{ ok: true; token: string; user: User; permissions: RolePermissionMatrix }>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }
    ),
  register: (payload: {
    nombre: string;
    nickname: string;
    email: string;
    password: string;
    institucion: string;
    cargo: string;
  }) =>
    apiRequest<{ ok: true; token: string; user: User; permissions: RolePermissionMatrix }>(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),
  forgotPassword: (email: string) =>
    apiRequest<{ ok: true; message: string; code?: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  resetPassword: (email: string, code: string, newPassword: string) =>
    apiRequest<{ ok: true; message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, code, newPassword }),
    }),
  me: () =>
    apiRequest<{ ok: true; user: User; permissions: RolePermissionMatrix }>('/auth/me'),
  updateProfile: (patch: Partial<User>) =>
    apiRequest<{ ok: true; user: User }>('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiRequest<{ ok: true; message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
};

export const bootstrapApi = {
  fetchAll: () => apiRequest<{ ok: true; data: DatabaseState }>('/bootstrap'),
};

export const bandsApi = {
  create: (data: Omit<Banda, 'id'>) =>
    apiRequest<{ ok: true; data: Banda }>('/bands', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: Omit<Banda, 'id'>) =>
    apiRequest<{ ok: true; data: Banda }>(`/bands/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  remove: (id: string) =>
    apiRequest<{ ok: true }>(`/bands/${id}`, { method: 'DELETE' }),
};

export const studentsApi = {
  create: (data: Omit<Estudiante, 'id'>) =>
    apiRequest<{ ok: true; data: Estudiante }>('/students', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: Omit<Estudiante, 'id'>) =>
    apiRequest<{ ok: true; data: Estudiante }>(`/students/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  remove: (id: string) =>
    apiRequest<{ ok: true }>(`/students/${id}`, { method: 'DELETE' }),
};

export const instrumentsApi = {
  create: (data: Omit<Instrumento, 'id'>) =>
    apiRequest<{ ok: true; data: Instrumento }>('/instruments', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: Omit<Instrumento, 'id'>) =>
    apiRequest<{ ok: true; data: Instrumento }>(`/instruments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  remove: (id: string) =>
    apiRequest<{ ok: true }>(`/instruments/${id}`, { method: 'DELETE' }),
  listLoans: () =>
    apiRequest<{ ok: true; data: AsignacionInstrumento[] }>('/instruments/loans'),
  loan: (
    instrumentId: string,
    payload: { estudianteId: string; fechaAsignacion?: string; estadoEntrega?: string; observaciones?: string }
  ) =>
    apiRequest<{ ok: true; data: { instrumento: Instrumento; asignacion: AsignacionInstrumento } }>(
      `/instruments/${instrumentId}/loan`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),
  returnInstrument: (
    instrumentId: string,
    payload: {
      fechaDevolucion?: string;
      estadoDevolucion?: string;
      estadoInstrumentoFinal?: 'Disponible' | 'En Mantenimiento' | 'Dañado';
      observaciones?: string;
    }
  ) =>
    apiRequest<{ ok: true; data: Instrumento }>(`/instruments/${instrumentId}/return`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const libraryApi = {
  create: (data: Omit<ArchivoMusical, 'id'>) =>
    apiRequest<{ ok: true; data: ArchivoMusical }>('/library', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: Omit<ArchivoMusical, 'id'>) =>
    apiRequest<{ ok: true; data: ArchivoMusical }>(`/library/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  remove: (id: string) =>
    apiRequest<{ ok: true }>(`/library/${id}`, { method: 'DELETE' }),
};

export const choreographiesApi = {
  create: (data: Omit<Coreografia, 'id' | 'actualizadoEn'>) =>
    apiRequest<{ ok: true; data: Coreografia }>('/choreographies', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: Omit<Coreografia, 'id' | 'actualizadoEn'>) =>
    apiRequest<{ ok: true; data: Coreografia }>(`/choreographies/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  duplicate: (id: string) =>
    apiRequest<{ ok: true; data: Coreografia }>(`/choreographies/${id}/duplicate`, {
      method: 'POST',
    }),
  remove: (id: string) =>
    apiRequest<{ ok: true }>(`/choreographies/${id}`, { method: 'DELETE' }),
};

export const compositionsApi = {
  create: (data: ComposicionMusical) =>
    apiRequest<{ ok: true; data: ComposicionMusical }>('/compositions', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: ComposicionMusical, silent = false) =>
    apiRequest<{ ok: true; data: ComposicionMusical }>(
      `/compositions/${id}?silent=${silent ? 'true' : 'false'}`,
      {
        method: 'PUT',
        body: JSON.stringify(data),
      }
    ),
  duplicate: (id: string) =>
    apiRequest<{ ok: true; data: ComposicionMusical }>(`/compositions/${id}/duplicate`, {
      method: 'POST',
    }),
  remove: (id: string) =>
    apiRequest<{ ok: true }>(`/compositions/${id}`, { method: 'DELETE' }),
  logIo: (
    id: string,
    payload: {
      operacion: 'Importación' | 'Exportación';
      formato: 'PDF' | 'MIDI' | 'MusicXML' | 'PNG' | 'MARCHCORE';
      nombreArchivo: string;
    }
  ) =>
    apiRequest<{ ok: true }>(`/compositions/${id}/io-logs`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const rehearsalsApi = {
  create: (data: Omit<Ensayo, 'id'>) =>
    apiRequest<{ ok: true; data: Ensayo }>('/rehearsals', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: Omit<Ensayo, 'id'>) =>
    apiRequest<{ ok: true; data: Ensayo }>(`/rehearsals/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  remove: (id: string) =>
    apiRequest<{ ok: true }>(`/rehearsals/${id}`, { method: 'DELETE' }),
  saveAttendance: (ensayoId: string, asistencias: RegistroAsistencia[]) =>
    apiRequest<{ ok: true; data: Ensayo }>(`/rehearsals/${ensayoId}/attendance`, {
      method: 'PUT',
      body: JSON.stringify({ asistencias }),
    }),
};

export const eventsApi = {
  create: (data: Omit<EventoPresentacion, 'id'>) =>
    apiRequest<{ ok: true; data: EventoPresentacion }>('/events', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: Omit<EventoPresentacion, 'id'>) =>
    apiRequest<{ ok: true; data: EventoPresentacion }>(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  remove: (id: string) =>
    apiRequest<{ ok: true }>(`/events/${id}`, { method: 'DELETE' }),
};

export const repertoireApi = {
  create: (data: Omit<RepertorioMusical, 'id'>) =>
    apiRequest<{ ok: true; data: RepertorioMusical }>('/repertoire', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: Omit<RepertorioMusical, 'id'>) =>
    apiRequest<{ ok: true; data: RepertorioMusical }>(`/repertoire/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  remove: (id: string) =>
    apiRequest<{ ok: true }>(`/repertoire/${id}`, { method: 'DELETE' }),
};

export const mediaApi = {
  upload: (file: File, categoria = 'archivo') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('categoria', categoria);
    return apiRequest<{ ok: true; data: { id: string; url: string; nombreOriginal: string } }>(
      '/media',
      {
        method: 'POST',
        body: formData,
      }
    );
  },
};

export const systemApi = {
  createUser: (data: Omit<User, 'id' | 'creadoEn' | 'ultimoAcceso'> & { password: string }) =>
    apiRequest<{ ok: true; data: User }>('/users', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateUser: (id: string, data: Partial<User>) =>
    apiRequest<{ ok: true; data: User }>(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteUser: (id: string) =>
    apiRequest<{ ok: true }>(`/users/${id}`, { method: 'DELETE' }),
  updateRolePermissions: (rol: RoleType, patch: Partial<RolePermissionMatrix>) =>
    apiRequest<{ ok: true; data: RolePermissionMatrix }>(`/roles/${encodeURIComponent(rol)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  updateConfig: (patch: Partial<ConfiguracionSistema>) =>
    apiRequest<{ ok: true; data: ConfiguracionSistema }>('/config', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  createBackup: (nombre: string, tipo: 'Manual' | 'Automático' = 'Manual') =>
    apiRequest<{ ok: true; data: RespaldoSistema }>('/backups', {
      method: 'POST',
      body: JSON.stringify({ nombre, tipo }),
    }),
  restoreBackupFromJson: (snapshot: DatabaseState, sourceName: string) =>
    apiRequest<{ ok: true; data: DatabaseState }>('/backups/restore', {
      method: 'POST',
      body: JSON.stringify({ snapshot, sourceName }),
    }),
  deleteBackup: (id: string) =>
    apiRequest<{ ok: true }>(`/backups/${id}`, { method: 'DELETE' }),
};
