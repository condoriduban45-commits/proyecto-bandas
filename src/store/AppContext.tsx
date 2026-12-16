import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  ArchivoMusical,
  Banda,
  ConfiguracionSistema,
  Coreografia,
  DatabaseState,
  Ensayo,
  Estudiante,
  EventoPresentacion,
  Instrumento,
  ModuleKey,
  RegistroAsistencia,
  RepertorioMusical,
  RespaldoSistema,
  RolePermissionMatrix,
  RoleType,
  User,
} from '../types';
import {
  validateCargo,
  validateDescriptiveText,
  validateEmail,
  validateFullName,
  validateNickname,
} from '../utils/validationRules';
import { INITIAL_DATABASE } from '../data/initialDatabase';
import { ComposicionMusical } from '../utils/musicTheoryEngine';
import { INITIAL_COMPOSICIONES } from '../data/initialCompositions';
import {
  authApi,
  bandsApi,
  bootstrapApi,
  checkBackendHealth,
  choreographiesApi,
  compositionsApi,
  eventsApi,
  getStoredToken,
  instrumentsApi,
  libraryApi,
  rehearsalsApi,
  repertoireApi,
  setStoredToken,
  studentsApi,
  systemApi,
} from '../services/api';

interface ToastNotification {
  id: string;
  message: string;
  type: 'exito' | 'info' | 'alerta';
}

export interface ReturnInstrumentPayload {
  fechaDevolucion?: string;
  estadoDevolucion?: string;
  estadoInstrumentoFinal?: 'Disponible' | 'En Mantenimiento' | 'Dañado';
  observaciones?: string;
}

interface AppContextType {
  db: DatabaseState;
  currentUser: User | null;
  authLoading: boolean;
  backendMode: 'neon' | 'local';
  activeModule: ModuleKey;
  setActiveModule: (m: ModuleKey) => void;
  selectedBandaId: string; // 'todas' or specific bandaId
  setSelectedBandaId: (id: string) => void;
  currentPermissions: RolePermissionMatrix;
  serverSyncStatus: 'sincronizado' | 'guardando' | 'local';
  lastSavedAt: string;
  toasts: ToastNotification[];
  notify: (message: string, type?: 'exito' | 'info' | 'alerta') => void;
  dismissToast: (id: string) => void;
  // Auth
  login: (
    email: string,
    password: string,
    remember?: boolean
  ) => Promise<{ ok: boolean; error?: string }>;
  registerAccount: (payload: {
    nombre: string;
    nickname: string;
    email: string;
    password: string;
    institucion: string;
    cargo: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  requestPasswordRecovery: (
    email: string
  ) => Promise<{ ok: boolean; code?: string; error?: string }>;
  resetPasswordWithCode: (
    email: string,
    code: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  updateUserProfile: (patch: Partial<User>) => Promise<{ ok: boolean; error?: string }>;
  changeUserPassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  // CRUD Bandas
  saveBanda: (banda: Omit<Banda, 'id'> & { id?: string }) => void;
  deleteBanda: (id: string) => void;
  // CRUD Estudiantes
  saveEstudiante: (est: Omit<Estudiante, 'id'> & { id?: string }) => void;
  deleteEstudiante: (id: string) => void;
  // CRUD Instrumentos y Devoluciones
  saveInstrumento: (inst: Omit<Instrumento, 'id'> & { id?: string }) => void;
  returnInstrumento: (instrumentId: string, payload?: ReturnInstrumentPayload) => void;
  deleteInstrumento: (id: string) => void;
  // CRUD Biblioteca Musical
  saveArchivoMusical: (arc: Omit<ArchivoMusical, 'id'> & { id?: string }) => void;
  deleteArchivoMusical: (id: string) => void;
  // CRUD Coreografías
  saveCoreografia: (cor: Coreografia) => void;
  duplicateCoreografia: (id: string) => Coreografia | null;
  deleteCoreografia: (id: string) => void;
  // CRUD Ensayos y Asistencia
  saveEnsayo: (ens: Omit<Ensayo, 'id'> & { id?: string }) => void;
  deleteEnsayo: (id: string) => void;
  saveAsistenciaEnsayo: (ensayoId: string, asistencias: RegistroAsistencia[]) => void;
  // CRUD Eventos
  saveEvento: (evt: Omit<EventoPresentacion, 'id'> & { id?: string }) => void;
  deleteEvento: (id: string) => void;
  // CRUD Repertorio
  saveRepertorio: (rep: Omit<RepertorioMusical, 'id'> & { id?: string }) => void;
  deleteRepertorio: (id: string) => void;
  // CRUD Creación de Partituras (Composiciones)
  saveComposicion: (comp: ComposicionMusical, silentAutoSave?: boolean) => void;
  duplicateComposicion: (id: string) => ComposicionMusical | null;
  deleteComposicion: (id: string) => void;
  // Backups & Seguridad
  createBackup: (nombre: string, tipo?: 'Manual' | 'Automático') => RespaldoSistema;
  restoreBackupData: (backupData: DatabaseState, sourceName: string) => void;
  deleteBackup: (id: string) => void;
  // Configuración & Usuarios
  updateConfiguracion: (patch: Partial<ConfiguracionSistema>) => void;
  saveUserByAdmin: (
    usr: Omit<User, 'id' | 'creadoEn' | 'ultimoAcceso' | 'password'> & {
      id?: string;
      password?: string;
    }
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteUserByAdmin: (id: string) => void;
  updateRolePermissionMatrix: (rol: RoleType, patch: Partial<RolePermissionMatrix>) => void;
}

const STORAGE_KEY = 'mbm_database_v24';
const SESSION_KEY = 'mbm_active_user_id_v24';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const safeStorage = {
  getItem(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key: string, value: string): void {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore in sandboxed iframe or file:// context
    }
  },
  removeItem(key: string): void {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore in sandboxed iframe
    }
  },
};

const safeSessionStorage = {
  getItem(key: string): string | null {
    try {
      return window.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key: string, value: string): void {
    try {
      window.sessionStorage.setItem(key, value);
    } catch {
      // Ignore in sandboxed iframe or file:// context
    }
  },
  removeItem(key: string): void {
    try {
      window.sessionStorage.removeItem(key);
    } catch {
      // Ignore in sandboxed iframe
    }
  },
};

function getLocalSessionUserId(): string | null {
  return safeStorage.getItem(SESSION_KEY) || safeSessionStorage.getItem(SESSION_KEY);
}

function setLocalSessionUserId(userId: string | null, persist = false): void {
  safeStorage.removeItem(SESSION_KEY);
  safeSessionStorage.removeItem(SESSION_KEY);
  if (userId) {
    if (persist) {
      safeStorage.setItem(SESSION_KEY, userId);
    } else {
      safeSessionStorage.setItem(SESSION_KEY, userId);
    }
  }
}

function clearAllAuthStorage(): void {
  setStoredToken(null);
  safeStorage.removeItem(SESSION_KEY);
  safeSessionStorage.removeItem(SESSION_KEY);
}

const AppContext = createContext<AppContextType | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<DatabaseState>(() => {
    try {
      const saved = safeStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // Fallback to initial
    }
    return INITIAL_DATABASE;
  });

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [backendMode, setBackendMode] = useState<'neon' | 'local'>('local');
  const [activeModule, setActiveModule] = useState<ModuleKey>('dashboard');
  const [selectedBandaId, setSelectedBandaId] = useState<string>('todas');
  const [serverSyncStatus, setServerSyncStatus] = useState<'sincronizado' | 'guardando' | 'local'>(
    'local'
  );
  const [lastSavedAt, setLastSavedAt] = useState<string>(new Date().toLocaleTimeString('es-ES'));
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [recoveryCodes, setRecoveryCodes] = useState<Record<string, string>>({});

  // Maps temporary frontend IDs (comp-..., cor-...) to real UUIDs returned by PostgreSQL
  const idMapRef = useRef<Map<string, string>>(new Map());
  const resolveId = (id: string) => idMapRef.current.get(id) || id;

  const notify = (message: string, type: 'exito' | 'info' | 'alerta' = 'exito') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const hydrateFromNeon = async () => {
    const boot = await bootstrapApi.fetchAll();
    const loaded: DatabaseState = {
      ...boot.data,
      composiciones:
        boot.data.composiciones && boot.data.composiciones.length > 0
          ? boot.data.composiciones
          : INITIAL_COMPOSICIONES,
    };
    setDb(loaded);
    setServerSyncStatus('sincronizado');
    setLastSavedAt(new Date().toLocaleTimeString('es-ES'));
  };

  // Bootstrapping: detect Neon/Express API first; fall back to local mode for file:// standalone
  useEffect(() => {
    let mounted = true;
    (async () => {
      const health = await checkBackendHealth();
      if (!mounted) return;

      if (health.online && health.dbConnected) {
        setBackendMode('neon');
        const token = getStoredToken();
        if (token) {
          try {
            const meRes = await authApi.me();
            if (!mounted) return;
            setCurrentUser(meRes.user);
            await hydrateFromNeon();
          } catch {
            clearAllAuthStorage();
            if (mounted) {
              setCurrentUser(null);
              setServerSyncStatus('sincronizado');
            }
          }
        } else {
          setCurrentUser(null);
          setServerSyncStatus('sincronizado');
        }
        if (mounted) setAuthLoading(false);
        return;
      }

      // Offline / standalone fallback (/api/db + localStorage)
      setBackendMode('local');
      let activeUsers = db.usuarios;
      try {
        const r = await fetch('/api/db');
        const res = await r.json();
        if (!mounted) return;
        if (res.initialized && res.data && res.data.bandas) {
          const loaded = {
            ...res.data,
            composiciones:
              res.data.composiciones && res.data.composiciones.length > 0
                ? res.data.composiciones
                : INITIAL_COMPOSICIONES,
          };
          setDb(loaded);
          activeUsers = loaded.usuarios || db.usuarios;
          safeStorage.setItem(STORAGE_KEY, JSON.stringify(loaded));
          setServerSyncStatus('sincronizado');
        } else {
          fetch('/api/db', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(db),
          }).catch(() => {});
        }
      } catch {
        if (mounted) setServerSyncStatus('local');
      } finally {
        if (mounted) {
          const savedUserId = getLocalSessionUserId();
          if (savedUserId) {
            const found = activeUsers.find((u) => u.id === savedUserId && u.activo);
            if (found) {
              setCurrentUser(found);
            } else {
              clearAllAuthStorage();
              setCurrentUser(null);
            }
          } else {
            setCurrentUser(null);
          }
          setAuthLoading(false);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const persistLocalFallback = (nextDb: DatabaseState) => {
    setDb(nextDb);
    if (backendMode === 'local') {
      safeStorage.setItem(STORAGE_KEY, JSON.stringify(nextDb));
      setServerSyncStatus('guardando');
      fetch('/api/db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextDb),
      })
        .then((r) => r.json())
        .then((res) => {
          if (res.ok) {
            setServerSyncStatus('sincronizado');
            setLastSavedAt(new Date().toLocaleTimeString('es-ES'));
          }
        })
        .catch(() => {
          setServerSyncStatus('local');
        });
    }
  };

  const runServerSync = (task: () => Promise<unknown>, errorPrefix: string) => {
    setServerSyncStatus('guardando');
    task()
      .then(() => {
        setServerSyncStatus('sincronizado');
        setLastSavedAt(new Date().toLocaleTimeString('es-ES'));
      })
      .catch((err) => {
        setServerSyncStatus('sincronizado');
        const msg = err instanceof Error ? err.message : 'Error de sincronización';
        notify(`${errorPrefix}: ${msg}`, 'alerta');
      });
  };

  const appendActivity = (
    state: DatabaseState,
    modulo: string,
    accion: string,
    tipo: 'info' | 'exito' | 'alerta' = 'exito'
  ): DatabaseState => {
    const newLog = {
      id: `log-${Date.now()}`,
      fecha: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
      usuario: currentUser?.nombre || 'Usuario',
      modulo,
      accion,
      tipo,
    };
    return {
      ...state,
      actividades: [newLog, ...state.actividades.slice(0, 39)],
    };
  };

  const currentPermissions: RolePermissionMatrix =
    db.permisosRoles.find((p) => p.rol === (currentUser?.rol || 'Asistente')) ||
    db.permisosRoles[0];

  // AUTH OPERATIONS
  const login = async (email: string, password: string, remember = false) => {
    let activeMode = backendMode;
    if (activeMode !== 'neon') {
      const recheck = await checkBackendHealth();
      if (recheck.online && recheck.dbConnected) {
        setBackendMode('neon');
        activeMode = 'neon';
      }
    }
    if (activeMode === 'neon') {
      try {
        const res = await authApi.login(email, password);
        setLocalSessionUserId(null);
        setStoredToken(res.token, remember);
        setCurrentUser(res.user);
        await hydrateFromNeon();
        notify(`Bienvenido(a), ${res.user.nombre} (${res.user.rol})`, 'exito');
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Error al iniciar sesión.',
        };
      }
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = db.usuarios.find(
      (u) => u.email.toLowerCase() === cleanEmail && u.password === password
    );
    if (!user) {
      return { ok: false, error: 'Correo electrónico o contraseña incorrectos.' };
    }
    if (!user.activo) {
      return { ok: false, error: 'Esta cuenta está desactivada. Contacta al Administrador.' };
    }
    const updatedUser: User = {
      ...user,
      ultimoAcceso: new Date().toLocaleString('es-ES'),
    };
    const nextDb = appendActivity(
      {
        ...db,
        usuarios: db.usuarios.map((u) => (u.id === user.id ? updatedUser : u)),
      },
      'Autenticación',
      `Inicio de sesión exitoso (${user.rol})`,
      'info'
    );
    persistLocalFallback(nextDb);
    setStoredToken(null);
    setLocalSessionUserId(updatedUser.id, remember);
    setCurrentUser(updatedUser);
    notify(`Bienvenido(a), ${updatedUser.nombre} (${updatedUser.rol})`, 'exito');
    return { ok: true };
  };

  const registerAccount = async (payload: {
    nombre: string;
    nickname: string;
    email: string;
    password: string;
    institucion: string;
    cargo: string;
  }) => {
    const nameCheck = validateFullName(payload.nombre);
    if (!nameCheck.valid) return { ok: false, error: nameCheck.error };
    const nickCheck = validateNickname(payload.nickname);
    if (!nickCheck.valid) return { ok: false, error: nickCheck.error };
    const emailCheck = validateEmail(payload.email);
    if (!emailCheck.valid) return { ok: false, error: emailCheck.error };
    const cargoCheck = validateCargo(payload.cargo);
    if (!cargoCheck.valid) return { ok: false, error: cargoCheck.error };
    const instCheck = validateDescriptiveText(
      payload.institucion || 'Institución Educativa',
      'Institución educativa',
      3,
      160
    );
    if (!instCheck.valid) return { ok: false, error: instCheck.error };

    let activeMode = backendMode;
    if (activeMode !== 'neon') {
      const recheck = await checkBackendHealth();
      if (recheck.online && recheck.dbConnected) {
        setBackendMode('neon');
        activeMode = 'neon';
      }
    }

    if (activeMode === 'neon') {
      try {
        const res = await authApi.register({
          nombre: nameCheck.normalized,
          nickname: nickCheck.normalized,
          email: emailCheck.normalized,
          password: payload.password,
          institucion: instCheck.normalized,
          cargo: cargoCheck.normalized,
        });
        setLocalSessionUserId(null);
        setStoredToken(res.token, false);
        setCurrentUser(res.user);
        await hydrateFromNeon();
        notify(`Cuenta creada exitosamente (${res.user.rol}). ¡Bienvenido(a), ${res.user.nombre}!`, 'exito');
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'No se pudo crear la cuenta.',
        };
      }
    }

    const cleanEmail = emailCheck.normalized;
    const cleanNick = nickCheck.normalized;
    if (db.usuarios.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'Ya existe una cuenta registrada con este correo electrónico.' };
    }
    if (db.usuarios.some((u) => (u.nickname || '').toLowerCase() === cleanNick)) {
      return { ok: false, error: 'Este nickname ya está en uso. Elige otro.' };
    }
    const initials = nameCheck.normalized
      .split(' ')
      .map((p) => p[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
    // El registro público siempre asigna el rol Asistente
    const newUser: User = {
      id: `usr-${Date.now()}`,
      nombre: nameCheck.normalized,
      nickname: cleanNick,
      email: cleanEmail,
      password: payload.password,
      rol: 'Asistente',
      cargo: cargoCheck.normalized,
      institucion: instCheck.normalized,
      telefono: '',
      avatar: initials || 'MB',
      biografia: 'Cuenta registrada en MARCHCORE.',
      activo: true,
      ultimoAcceso: new Date().toLocaleString('es-ES'),
      creadoEn: new Date().toISOString().slice(0, 10),
    };
    const nextDb = appendActivity(
      { ...db, usuarios: [...db.usuarios, newUser] },
      'Cuentas',
      `Nueva cuenta creada: ${newUser.nombre} (${newUser.rol})`,
      'exito'
    );
    persistLocalFallback(nextDb);
    setStoredToken(null);
    setLocalSessionUserId(newUser.id, false);
    setCurrentUser(newUser);
    notify(`Cuenta creada exitosamente (Asistente). ¡Bienvenido(a), ${newUser.nombre}!`, 'exito');
    return { ok: true };
  };

  const logout = () => {
    if (
      currentUser?.rol === 'Administrador' &&
      db.configuracion.respaldoAutomatico &&
      db.configuracion.frecuenciaRespaldo === 'Al cerrar sesión'
    ) {
      createBackup('Respaldo Automático al Cerrar Sesión', 'Automático');
    }
    clearAllAuthStorage();
    setCurrentUser(null);
    setActiveModule('dashboard');
    setSelectedBandaId('todas');
    notify('Has cerrado sesión correctamente.', 'info');
  };

  const requestPasswordRecovery = async (email: string) => {
    if (backendMode === 'neon') {
      try {
        const res = await authApi.forgotPassword(email);
        if (res.code) {
          notify(`Código de recuperación generado para ${email}: ${res.code}`, 'info');
        } else {
          notify('Se generó el código de recuperación para tu cuenta.', 'info');
        }
        return { ok: true, code: res.code };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Correo no encontrado.',
        };
      }
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = db.usuarios.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user) {
      return { ok: false, error: 'No encontramos ninguna cuenta asociada a este correo.' };
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setRecoveryCodes((prev) => ({ ...prev, [cleanEmail]: code }));
    notify(`Código de recuperación generado para ${cleanEmail}: ${code}`, 'info');
    return { ok: true, code };
  };

  const resetPasswordWithCode = async (email: string, code: string, newPassword: string) => {
    if (backendMode === 'neon') {
      try {
        await authApi.resetPassword(email, code, newPassword);
        notify('Contraseña restablecida con éxito. Ya puedes iniciar sesión.', 'exito');
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'El código es inválido o expiró.',
        };
      }
    }

    const cleanEmail = email.trim().toLowerCase();
    const expected = recoveryCodes[cleanEmail];
    if (!expected || expected !== code.trim()) {
      return { ok: false, error: 'El código de verificación es inválido o ha expirado.' };
    }
    const nextDb = appendActivity(
      {
        ...db,
        usuarios: db.usuarios.map((u) =>
          u.email.toLowerCase() === cleanEmail ? { ...u, password: newPassword } : u
        ),
      },
      'Seguridad',
      `Contraseña restablecida para ${cleanEmail}`,
      'exito'
    );
    persistLocalFallback(nextDb);
    notify('Contraseña restablecida con éxito. Ya puedes iniciar sesión.', 'exito');
    return { ok: true };
  };

  const updateUserProfile = async (
    patch: Partial<User>
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!currentUser) return { ok: false, error: 'No hay sesión activa.' };

    // Nunca permitir cambiar rol ni estado desde el perfil propio
    const { rol: _ignoredRol, activo: _ignoredActivo, ...safePatch } = patch;
    const normalizedPatch: Partial<User> = { ...safePatch };

    if (safePatch.nombre !== undefined) {
      const check = validateFullName(safePatch.nombre);
      if (!check.valid) return { ok: false, error: check.error };
      normalizedPatch.nombre = check.normalized;
    }
    if (safePatch.nickname !== undefined) {
      const check = validateNickname(safePatch.nickname);
      if (!check.valid) return { ok: false, error: check.error };
      if (
        backendMode === 'local' &&
        db.usuarios.some(
          (u) => u.id !== currentUser.id && (u.nickname || '').toLowerCase() === check.normalized
        )
      ) {
        return { ok: false, error: 'Este nickname ya está en uso por otro usuario.' };
      }
      normalizedPatch.nickname = check.normalized;
    }
    if (safePatch.cargo !== undefined) {
      const check = validateCargo(safePatch.cargo);
      if (!check.valid) return { ok: false, error: check.error };
      normalizedPatch.cargo = check.normalized;
    }
    if (safePatch.institucion !== undefined && safePatch.institucion.trim()) {
      const check = validateDescriptiveText(safePatch.institucion, 'Institución educativa', 3, 160);
      if (!check.valid) return { ok: false, error: check.error };
      normalizedPatch.institucion = check.normalized;
    }

    if (backendMode === 'neon') {
      try {
        setServerSyncStatus('guardando');
        const res = await authApi.updateProfile(normalizedPatch);
        setCurrentUser(res.user);
        setDb((prev) => ({
          ...prev,
          usuarios: prev.usuarios.map((u) => (u.id === res.user.id ? res.user : u)),
        }));
        setServerSyncStatus('sincronizado');
        setLastSavedAt(new Date().toLocaleTimeString('es-ES'));
        notify('Perfil actualizado correctamente.');
        return { ok: true };
      } catch (err) {
        setServerSyncStatus('sincronizado');
        const msg = err instanceof Error ? err.message : 'Error al actualizar perfil';
        notify(msg, 'alerta');
        return { ok: false, error: msg };
      }
    }

    const updated = { ...currentUser, ...normalizedPatch };
    setCurrentUser(updated);
    const nextDb = appendActivity(
      {
        ...db,
        usuarios: db.usuarios.map((u) => (u.id === updated.id ? updated : u)),
      },
      'Perfil',
      `Actualizó datos del perfil de usuario (${updated.nombre})`,
      'exito'
    );
    persistLocalFallback(nextDb);
    notify('Perfil actualizado correctamente.');
    return { ok: true };
  };

  const changeUserPassword = async (currentPassword: string, newPassword: string) => {
    if (!currentUser) return { ok: false, error: 'No hay sesión activa.' };
    if (backendMode === 'neon') {
      try {
        await authApi.changePassword(currentPassword, newPassword);
        notify('Tu contraseña ha sido actualizada con éxito.', 'exito');
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'No se pudo cambiar la contraseña.',
        };
      }
    }

    if (currentUser.password !== currentPassword) {
      return { ok: false, error: 'La contraseña actual ingresada no es correcta.' };
    }
    updateUserProfile({ password: newPassword });
    notify('Tu contraseña ha sido actualizada con éxito.', 'exito');
    return { ok: true };
  };

  // BANDAS
  const saveBanda = (bandaData: Omit<Banda, 'id'> & { id?: string }) => {
    const isEdit = Boolean(bandaData.id);
    const tempId = bandaData.id || `banda-${Date.now()}`;
    const record: Banda = { ...bandaData, id: tempId };
    const nextBandas = isEdit
      ? db.bandas.map((b) => (b.id === tempId ? record : b))
      : [...db.bandas, record];
    const nextDb = appendActivity(
      { ...db, bandas: nextBandas },
      'Bandas',
      `${isEdit ? 'Actualizó' : 'Registró'} la banda "${record.nombre}"`,
      'exito'
    );
    persistLocalFallback(nextDb);
    notify(`Banda "${record.nombre}" ${isEdit ? 'actualizada' : 'creada'} correctamente.`);

    if (backendMode === 'neon') {
      const realId = resolveId(tempId);
      runServerSync(async () => {
        const { id: _ignored, ...payload } = bandaData;
        const res =
          isEdit && UUID_REGEX.test(realId)
            ? await bandsApi.update(realId, payload)
            : await bandsApi.create(payload);
        if (!isEdit) idMapRef.current.set(tempId, res.data.id);
        setDb((prev) => ({
          ...prev,
          bandas: prev.bandas.map((b) => (b.id === tempId || b.id === res.data.id ? res.data : b)),
        }));
      }, 'Error al guardar banda');
    }
  };

  const deleteBanda = (id: string) => {
    if (!currentPermissions.eliminarBandas) {
      notify('Tu rol actual no tiene permisos para eliminar bandas.', 'alerta');
      return;
    }
    const target = db.bandas.find((b) => b.id === id);
    if (!target) return;
    const nextDb = appendActivity(
      { ...db, bandas: db.bandas.filter((b) => b.id !== id) },
      'Bandas',
      `Eliminó la banda "${target.nombre}"`,
      'alerta'
    );
    if (selectedBandaId === id) setSelectedBandaId('todas');
    persistLocalFallback(nextDb);
    notify(`Banda "${target.nombre}" eliminada.`, 'info');

    if (backendMode === 'neon') {
      const realId = resolveId(id);
      if (UUID_REGEX.test(realId)) {
        runServerSync(() => bandsApi.remove(realId), 'Error al eliminar banda');
      }
    }
  };

  // ESTUDIANTES
  const saveEstudiante = (estData: Omit<Estudiante, 'id'> & { id?: string }) => {
    const isEdit = Boolean(estData.id);
    const tempId = estData.id || `est-${Date.now()}`;
    const record: Estudiante = { ...estData, id: tempId };
    const nextList = isEdit
      ? db.estudiantes.map((e) => (e.id === tempId ? record : e))
      : [record, ...db.estudiantes];
    const nextDb = appendActivity(
      { ...db, estudiantes: nextList },
      'Estudiantes',
      `${isEdit ? 'Editó' : 'Registró'} al integrante ${record.numeroIntegrante} — ${record.nombreCompleto}`,
      'exito'
    );
    persistLocalFallback(nextDb);
    notify(`Estudiante "${record.nombreCompleto}" guardado correctamente.`);

    if (backendMode === 'neon') {
      const realId = resolveId(tempId);
      runServerSync(async () => {
        const { id: _ignored, ...payload } = estData;
        const cleanPayload = { ...payload, bandaId: resolveId(payload.bandaId) };
        const res =
          isEdit && UUID_REGEX.test(realId)
            ? await studentsApi.update(realId, cleanPayload)
            : await studentsApi.create(cleanPayload);
        if (!isEdit) idMapRef.current.set(tempId, res.data.id);
        setDb((prev) => ({
          ...prev,
          estudiantes: prev.estudiantes.map((e) =>
            e.id === tempId || e.id === res.data.id ? res.data : e
          ),
        }));
      }, 'Error al guardar estudiante');
    }
  };

  const deleteEstudiante = (id: string) => {
    const target = db.estudiantes.find((e) => e.id === id);
    if (!target) return;
    const nextDb = appendActivity(
      { ...db, estudiantes: db.estudiantes.filter((e) => e.id !== id) },
      'Estudiantes',
      `Eliminó registro del estudiante ${target.nombreCompleto}`,
      'alerta'
    );
    persistLocalFallback(nextDb);
    notify(`Estudiante "${target.nombreCompleto}" eliminado.`, 'info');

    if (backendMode === 'neon') {
      const realId = resolveId(id);
      if (UUID_REGEX.test(realId)) {
        runServerSync(() => studentsApi.remove(realId), 'Error al eliminar estudiante');
      }
    }
  };

  // INSTRUMENTOS Y DEVOLUCIONES
  const saveInstrumento = (instData: Omit<Instrumento, 'id'> & { id?: string }) => {
    const isEdit = Boolean(instData.id);
    const tempId = instData.id || `inst-${Date.now()}`;
    const record: Instrumento = { ...instData, id: tempId };
    const nextList = isEdit
      ? db.instrumentos.map((i) => (i.id === tempId ? record : i))
      : [record, ...db.instrumentos];
    let nextAsignaciones = db.asignaciones;
    if (record.estado === 'Prestado' && record.responsableId) {
      const existsSame = db.asignaciones.some(
        (a) =>
          a.instrumentoId === tempId &&
          a.estudianteId === record.responsableId &&
          a.estadoPrestamo !== 'Devuelto'
      );
      if (!existsSame) {
        nextAsignaciones = [
          {
            id: `asg-${Date.now()}`,
            instrumentoId: tempId,
            instrumentoNombre: record.nombre,
            numeroSerie: record.numeroSerie,
            estudianteId: record.responsableId,
            estudianteNombre: record.responsableNombre,
            fechaAsignacion: record.fechaAsignacion || new Date().toISOString().slice(0, 10),
            estadoPrestamo: 'Activo',
            estadoEntrega: 'Óptimo',
            observaciones: record.observaciones,
          },
          ...db.asignaciones,
        ];
      }
    }
    const nextDb = appendActivity(
      { ...db, instrumentos: nextList, asignaciones: nextAsignaciones },
      'Instrumentos',
      `${isEdit ? 'Actualizó' : 'Registró'} instrumento ${record.nombre} (${record.numeroSerie || 'S/N'})`,
      'exito'
    );
    persistLocalFallback(nextDb);
    notify(`Instrumento "${record.nombre}" guardado en el inventario.`);

    if (backendMode === 'neon') {
      const realId = resolveId(tempId);
      runServerSync(async () => {
        const { id: _ignored, ...payload } = instData;
        const cleanPayload = {
          ...payload,
          bandaId: resolveId(payload.bandaId),
          responsableId: payload.responsableId ? resolveId(payload.responsableId) : '',
        };
        const res =
          isEdit && UUID_REGEX.test(realId)
            ? await instrumentsApi.update(realId, cleanPayload)
            : await instrumentsApi.create(cleanPayload);
        if (!isEdit) idMapRef.current.set(tempId, res.data.id);
        const loansRes = await instrumentsApi.listLoans();
        setDb((prev) => ({
          ...prev,
          instrumentos: prev.instrumentos.map((i) =>
            i.id === tempId || i.id === res.data.id ? res.data : i
          ),
          asignaciones: loansRes.data,
        }));
      }, 'Error al guardar instrumento');
    }
  };

  const returnInstrumento = (instrumentId: string, payload: ReturnInstrumentPayload = {}) => {
    const target = db.instrumentos.find((i) => i.id === instrumentId);
    if (!target) return;
    const today = new Date().toISOString().slice(0, 10);
    const finalStatus = payload.estadoInstrumentoFinal || 'Disponible';
    const nextInstrumentos = db.instrumentos.map((i) =>
      i.id === instrumentId
        ? {
            ...i,
            estado: finalStatus,
            responsableId: '',
            responsableNombre:
              finalStatus === 'Disponible' ? 'En Almacén Central' : 'Sin asignar (Taller)',
            fechaAsignacion: payload.fechaDevolucion || today,
          }
        : i
    );
    const nextAsignaciones = db.asignaciones.map((a) =>
      a.instrumentoId === instrumentId && a.estadoPrestamo !== 'Devuelto'
        ? {
            ...a,
            fechaDevolucion: payload.fechaDevolucion || today,
            estadoPrestamo: 'Devuelto' as const,
            estadoDevolucion: payload.estadoDevolucion || 'Óptimo',
          }
        : a
    );
    const nextDb = appendActivity(
      { ...db, instrumentos: nextInstrumentos, asignaciones: nextAsignaciones },
      'Instrumentos',
      `Registró devolución de ${target.nombre} (${target.numeroSerie}) → ${finalStatus}`,
      'info'
    );
    persistLocalFallback(nextDb);
    notify(`Devolución de "${target.nombre}" registrada correctamente.`, 'exito');

    if (backendMode === 'neon') {
      const realId = resolveId(instrumentId);
      if (UUID_REGEX.test(realId)) {
        runServerSync(async () => {
          const res = await instrumentsApi.returnInstrument(realId, payload);
          const loansRes = await instrumentsApi.listLoans();
          setDb((prev) => ({
            ...prev,
            instrumentos: prev.instrumentos.map((i) => (i.id === res.data.id ? res.data : i)),
            asignaciones: loansRes.data,
          }));
        }, 'Error al registrar devolución');
      }
    }
  };

  const deleteInstrumento = (id: string) => {
    const target = db.instrumentos.find((i) => i.id === id);
    if (!target) return;
    const nextDb = appendActivity(
      { ...db, instrumentos: db.instrumentos.filter((i) => i.id !== id) },
      'Instrumentos',
      `Dio de baja el instrumento ${target.nombre} (${target.numeroSerie})`,
      'alerta'
    );
    persistLocalFallback(nextDb);
    notify('Instrumento eliminado del inventario.', 'info');

    if (backendMode === 'neon') {
      const realId = resolveId(id);
      if (UUID_REGEX.test(realId)) {
        runServerSync(() => instrumentsApi.remove(realId), 'Error al eliminar instrumento');
      }
    }
  };

  // BIBLIOTECA MUSICAL
  const saveArchivoMusical = (arcData: Omit<ArchivoMusical, 'id'> & { id?: string }) => {
    const isEdit = Boolean(arcData.id);
    const tempId = arcData.id || `arc-${Date.now()}`;
    const record: ArchivoMusical = { ...arcData, id: tempId };
    const nextList = isEdit
      ? db.archivosMusicales.map((a) => (a.id === tempId ? record : a))
      : [record, ...db.archivosMusicales];
    const nextDb = appendActivity(
      { ...db, archivosMusicales: nextList },
      'Biblioteca Musical',
      `${isEdit ? 'Actualizó' : 'Subió'} archivo "${record.nombre}" (${record.categoria})`,
      'exito'
    );
    persistLocalFallback(nextDb);
    notify(`Archivo musical "${record.nombre}" guardado en la biblioteca.`);

    if (backendMode === 'neon') {
      const realId = resolveId(tempId);
      runServerSync(async () => {
        const { id: _ignored, ...payload } = arcData;
        const cleanPayload = { ...payload, bandaId: resolveId(payload.bandaId) };
        const res =
          isEdit && UUID_REGEX.test(realId)
            ? await libraryApi.update(realId, cleanPayload)
            : await libraryApi.create(cleanPayload);
        if (!isEdit) idMapRef.current.set(tempId, res.data.id);
        setDb((prev) => ({
          ...prev,
          archivosMusicales: prev.archivosMusicales.map((a) =>
            a.id === tempId || a.id === res.data.id ? res.data : a
          ),
        }));
      }, 'Error al guardar archivo musical');
    }
  };

  const deleteArchivoMusical = (id: string) => {
    const target = db.archivosMusicales.find((a) => a.id === id);
    if (!target) return;
    const nextDb = appendActivity(
      { ...db, archivosMusicales: db.archivosMusicales.filter((a) => a.id !== id) },
      'Biblioteca Musical',
      `Eliminó archivo musical "${target.nombre}"`,
      'alerta'
    );
    persistLocalFallback(nextDb);
    notify(`Archivo "${target.nombre}" eliminado.`, 'info');

    if (backendMode === 'neon') {
      const realId = resolveId(id);
      if (UUID_REGEX.test(realId)) {
        runServerSync(() => libraryApi.remove(realId), 'Error al eliminar archivo musical');
      }
    }
  };

  // COREOGRAFÍAS
  const saveCoreografia = (cor: Coreografia) => {
    const resolvedId = resolveId(cor.id);
    const exists = db.coreografias.some((c) => c.id === cor.id || c.id === resolvedId);
    const updated: Coreografia = {
      ...cor,
      actualizadoEn: new Date().toLocaleString('es-ES'),
    };
    const nextList = exists
      ? db.coreografias.map((c) => (c.id === cor.id || c.id === resolvedId ? updated : c))
      : [updated, ...db.coreografias];
    const nextDb = appendActivity(
      { ...db, coreografias: nextList },
      'Coreografías',
      `Guardó proyecto de coreografía "${updated.nombre}" (${updated.escenas.length} escenas)`,
      'exito'
    );
    persistLocalFallback(nextDb);
    notify(`Coreografía "${updated.nombre}" guardada en la base de datos.`);

    if (backendMode === 'neon') {
      const isUuid = UUID_REGEX.test(resolvedId);
      runServerSync(async () => {
        const { id: _id, actualizadoEn: _upd, ...payload } = updated;
        const cleanPayload = {
          ...payload,
          bandaId: resolveId(payload.bandaId),
          repertorioId: payload.repertorioId ? resolveId(payload.repertorioId) : null,
          composicionId: payload.composicionId ? resolveId(payload.composicionId) : null,
        };
        const res = isUuid
          ? await choreographiesApi.update(resolvedId, cleanPayload as never)
          : await choreographiesApi.create(cleanPayload as never);
        if (!isUuid) idMapRef.current.set(cor.id, res.data.id);
        setDb((prev) => ({
          ...prev,
          coreografias: prev.coreografias.map((c) =>
            c.id === cor.id || c.id === res.data.id ? res.data : c
          ),
        }));
      }, 'Error al guardar coreografía');
    }
  };

  const duplicateCoreografia = (id: string): Coreografia | null => {
    const resolvedId = resolveId(id);
    const orig = db.coreografias.find((c) => c.id === id || c.id === resolvedId);
    if (!orig) return null;
    const tempId = `cor-${Date.now()}`;
    const copy: Coreografia = {
      ...JSON.parse(JSON.stringify(orig)),
      id: tempId,
      nombre: `${orig.nombre} (Copia)`,
      actualizadoEn: new Date().toLocaleString('es-ES'),
    };
    const nextDb = appendActivity(
      { ...db, coreografias: [copy, ...db.coreografias] },
      'Coreografías',
      `Duplicó la coreografía "${orig.nombre}"`,
      'info'
    );
    persistLocalFallback(nextDb);
    notify(`Coreografía duplicada: "${copy.nombre}"`, 'exito');

    if (backendMode === 'neon' && UUID_REGEX.test(resolvedId)) {
      runServerSync(async () => {
        const res = await choreographiesApi.duplicate(resolvedId);
        idMapRef.current.set(tempId, res.data.id);
        setDb((prev) => ({
          ...prev,
          coreografias: prev.coreografias.map((c) => (c.id === tempId ? res.data : c)),
        }));
      }, 'Error al duplicar coreografía');
    }

    return copy;
  };

  const deleteCoreografia = (id: string) => {
    if (db.coreografias.length <= 1) {
      notify('Debe existir al menos una coreografía activa en el sistema.', 'alerta');
      return;
    }
    const resolvedId = resolveId(id);
    const target = db.coreografias.find((c) => c.id === id || c.id === resolvedId);
    if (!target) return;
    const nextDb = appendActivity(
      {
        ...db,
        coreografias: db.coreografias.filter((c) => c.id !== id && c.id !== resolvedId),
      },
      'Coreografías',
      `Eliminó la coreografía "${target.nombre}"`,
      'alerta'
    );
    persistLocalFallback(nextDb);
    notify(`Coreografía "${target.nombre}" eliminada.`, 'info');

    if (backendMode === 'neon' && UUID_REGEX.test(resolvedId)) {
      runServerSync(() => choreographiesApi.remove(resolvedId), 'Error al eliminar coreografía');
    }
  };

  // ENSAYOS Y ASISTENCIA
  const saveEnsayo = (ensData: Omit<Ensayo, 'id'> & { id?: string }) => {
    const isEdit = Boolean(ensData.id);
    const tempId = ensData.id || `ens-${Date.now()}`;
    const record: Ensayo = { ...ensData, id: tempId };
    const nextList = isEdit
      ? db.ensayos.map((e) => (e.id === tempId ? record : e))
      : [record, ...db.ensayos];
    const nextDb = appendActivity(
      { ...db, ensayos: nextList },
      'Ensayos',
      `${isEdit ? 'Actualizó' : 'Programó'} ensayo para el ${record.fecha} (${record.seccion})`,
      'exito'
    );
    persistLocalFallback(nextDb);
    notify(`Ensayo del ${record.fecha} guardado correctamente.`);

    if (backendMode === 'neon') {
      const realId = resolveId(tempId);
      runServerSync(async () => {
        const { id: _ignored, ...payload } = ensData;
        const cleanPayload = { ...payload, bandaId: resolveId(payload.bandaId) };
        const res =
          isEdit && UUID_REGEX.test(realId)
            ? await rehearsalsApi.update(realId, cleanPayload)
            : await rehearsalsApi.create(cleanPayload);
        if (!isEdit) idMapRef.current.set(tempId, res.data.id);
        setDb((prev) => ({
          ...prev,
          ensayos: prev.ensayos.map((e) =>
            e.id === tempId || e.id === res.data.id ? res.data : e
          ),
        }));
      }, 'Error al guardar ensayo');
    }
  };

  const deleteEnsayo = (id: string) => {
    const nextDb = appendActivity(
      { ...db, ensayos: db.ensayos.filter((e) => e.id !== id) },
      'Ensayos',
      'Eliminó registro de ensayo',
      'alerta'
    );
    persistLocalFallback(nextDb);
    notify('Ensayo eliminado del calendario.', 'info');

    if (backendMode === 'neon') {
      const realId = resolveId(id);
      if (UUID_REGEX.test(realId)) {
        runServerSync(() => rehearsalsApi.remove(realId), 'Error al eliminar ensayo');
      }
    }
  };

  const saveAsistenciaEnsayo = (ensayoId: string, asistencias: RegistroAsistencia[]) => {
    const nextList = db.ensayos.map((e) => (e.id === ensayoId ? { ...e, asistencias } : e));
    const presentes = asistencias.filter((a) => a.estado === 'Presente').length;
    const nextDb = appendActivity(
      { ...db, ensayos: nextList },
      'Asistencia',
      `Registró asistencia de ensayo (${presentes}/${asistencias.length} presentes)`,
      'exito'
    );
    persistLocalFallback(nextDb);
    notify(
      `Planilla de asistencia guardada (${presentes}/${asistencias.length} presentes).`,
      'exito'
    );

    if (backendMode === 'neon') {
      const realId = resolveId(ensayoId);
      if (UUID_REGEX.test(realId)) {
        runServerSync(async () => {
          const clean = asistencias.map((a) => ({
            ...a,
            estudianteId: resolveId(a.estudianteId),
          }));
          const res = await rehearsalsApi.saveAttendance(realId, clean);
          setDb((prev) => ({
            ...prev,
            ensayos: prev.ensayos.map((e) => (e.id === res.data.id ? res.data : e)),
          }));
        }, 'Error al guardar asistencia');
      }
    }
  };

  // EVENTOS
  const saveEvento = (evtData: Omit<EventoPresentacion, 'id'> & { id?: string }) => {
    const isEdit = Boolean(evtData.id);
    const tempId = evtData.id || `evt-${Date.now()}`;
    const record: EventoPresentacion = { ...evtData, id: tempId };
    const nextList = isEdit
      ? db.eventos.map((e) => (e.id === tempId ? record : e))
      : [record, ...db.eventos];
    const nextDb = appendActivity(
      { ...db, eventos: nextList },
      'Eventos',
      `${isEdit ? 'Actualizó' : 'Creó'} presentación "${record.nombre}"`,
      'exito'
    );
    persistLocalFallback(nextDb);
    notify(`Evento "${record.nombre}" guardado correctamente.`);

    if (backendMode === 'neon') {
      const realId = resolveId(tempId);
      runServerSync(async () => {
        const { id: _ignored, ...payload } = evtData;
        const cleanPayload = { ...payload, bandaId: resolveId(payload.bandaId) };
        const res =
          isEdit && UUID_REGEX.test(realId)
            ? await eventsApi.update(realId, cleanPayload)
            : await eventsApi.create(cleanPayload);
        if (!isEdit) idMapRef.current.set(tempId, res.data.id);
        setDb((prev) => ({
          ...prev,
          eventos: prev.eventos.map((e) =>
            e.id === tempId || e.id === res.data.id ? res.data : e
          ),
        }));
      }, 'Error al guardar evento');
    }
  };

  const deleteEvento = (id: string) => {
    const nextDb = appendActivity(
      { ...db, eventos: db.eventos.filter((e) => e.id !== id) },
      'Eventos',
      'Eliminó evento del calendario de presentaciones',
      'alerta'
    );
    persistLocalFallback(nextDb);
    notify('Evento eliminado.', 'info');

    if (backendMode === 'neon') {
      const realId = resolveId(id);
      if (UUID_REGEX.test(realId)) {
        runServerSync(() => eventsApi.remove(realId), 'Error al eliminar evento');
      }
    }
  };

  // REPERTORIO
  const saveRepertorio = (repData: Omit<RepertorioMusical, 'id'> & { id?: string }) => {
    const isEdit = Boolean(repData.id);
    const tempId = repData.id || `rep-${Date.now()}`;
    const record: RepertorioMusical = { ...repData, id: tempId };
    const nextList = isEdit
      ? db.repertorios.map((r) => (r.id === tempId ? record : r))
      : [record, ...db.repertorios];
    const nextDb = appendActivity(
      { ...db, repertorios: nextList },
      'Planificación Musical',
      `${isEdit ? 'Actualizó' : 'Registró'} repertorio "${record.titulo}" (${record.tonalidad}, ${record.bpm} BPM)`,
      'exito'
    );
    persistLocalFallback(nextDb);
    notify(`Obra "${record.titulo}" guardada en el repertorio.`);

    if (backendMode === 'neon') {
      const realId = resolveId(tempId);
      runServerSync(async () => {
        const { id: _ignored, ...payload } = repData;
        const cleanPayload = {
          ...payload,
          bandaId: resolveId(payload.bandaId),
          partituraId: payload.partituraId ? resolveId(payload.partituraId) : '',
          audioId: payload.audioId ? resolveId(payload.audioId) : '',
          coreografiaId: payload.coreografiaId ? resolveId(payload.coreografiaId) : '',
          eventoAsignadoId: payload.eventoAsignadoId ? resolveId(payload.eventoAsignadoId) : '',
        };
        const res =
          isEdit && UUID_REGEX.test(realId)
            ? await repertoireApi.update(realId, cleanPayload)
            : await repertoireApi.create(cleanPayload);
        if (!isEdit) idMapRef.current.set(tempId, res.data.id);
        setDb((prev) => ({
          ...prev,
          repertorios: prev.repertorios.map((r) =>
            r.id === tempId || r.id === res.data.id ? res.data : r
          ),
        }));
      }, 'Error al guardar repertorio');
    }
  };

  const deleteRepertorio = (id: string) => {
    const nextDb = appendActivity(
      { ...db, repertorios: db.repertorios.filter((r) => r.id !== id) },
      'Planificación Musical',
      'Eliminó obra del repertorio',
      'alerta'
    );
    persistLocalFallback(nextDb);
    notify('Obra eliminada del repertorio.', 'info');

    if (backendMode === 'neon') {
      const realId = resolveId(id);
      if (UUID_REGEX.test(realId)) {
        runServerSync(() => repertoireApi.remove(realId), 'Error al eliminar obra del repertorio');
      }
    }
  };

  // COMPOSICIONES (CREACIÓN DE PARTITURAS)
  const saveComposicion = (comp: ComposicionMusical, silentAutoSave = false) => {
    const currentList = db.composiciones || INITIAL_COMPOSICIONES;
    const resolvedId = resolveId(comp.id);
    const exists = currentList.some((c) => c.id === comp.id || c.id === resolvedId);
    const updated: ComposicionMusical = {
      ...comp,
      actualizadoEn: new Date().toLocaleString('es-ES'),
    };
    const nextList = exists
      ? currentList.map((c) => (c.id === comp.id || c.id === resolvedId ? updated : c))
      : [updated, ...currentList];
    const nextDb = silentAutoSave
      ? { ...db, composiciones: nextList }
      : appendActivity(
          { ...db, composiciones: nextList },
          'Creación de Partituras',
          `Guardó partitura "${updated.titulo}" (${updated.pentagramas.length} instrumentos, ${updated.compases.length} compases)`,
          'exito'
        );
    persistLocalFallback(nextDb);
    if (!silentAutoSave) {
      notify(`Partitura "${updated.titulo}" guardada en la base de datos.`);
    }

    if (backendMode === 'neon') {
      const isUuid = UUID_REGEX.test(resolvedId);
      runServerSync(async () => {
        const cleanPayload: ComposicionMusical = {
          ...updated,
          bandaId: resolveId(updated.bandaId) || db.bandas[0]?.id || updated.bandaId,
        };
        const res = isUuid
          ? await compositionsApi.update(resolvedId, cleanPayload, silentAutoSave)
          : await compositionsApi.create(cleanPayload);
        if (!isUuid) idMapRef.current.set(comp.id, res.data.id);
        setDb((prev) => ({
          ...prev,
          composiciones: (prev.composiciones || []).map((c) =>
            c.id === comp.id || c.id === res.data.id ? res.data : c
          ),
        }));
      }, 'Error al guardar partitura');
    }
  };

  const duplicateComposicion = (id: string): ComposicionMusical | null => {
    const currentList = db.composiciones || INITIAL_COMPOSICIONES;
    const resolvedId = resolveId(id);
    const orig = currentList.find((c) => c.id === id || c.id === resolvedId);
    if (!orig) return null;
    const tempId = `comp-${Date.now()}`;
    const copy: ComposicionMusical = {
      ...JSON.parse(JSON.stringify(orig)),
      id: tempId,
      titulo: `${orig.titulo} (Copia)`,
      actualizadoEn: new Date().toLocaleString('es-ES'),
    };
    const nextDb = appendActivity(
      { ...db, composiciones: [copy, ...currentList] },
      'Creación de Partituras',
      `Duplicó la composición "${orig.titulo}"`,
      'info'
    );
    persistLocalFallback(nextDb);
    notify(`Composición duplicada: "${copy.titulo}"`, 'exito');

    if (backendMode === 'neon' && UUID_REGEX.test(resolvedId)) {
      runServerSync(async () => {
        const res = await compositionsApi.duplicate(resolvedId);
        idMapRef.current.set(tempId, res.data.id);
        setDb((prev) => ({
          ...prev,
          composiciones: (prev.composiciones || []).map((c) => (c.id === tempId ? res.data : c)),
        }));
      }, 'Error al duplicar partitura');
    }

    return copy;
  };

  const deleteComposicion = (id: string) => {
    const currentList = db.composiciones || INITIAL_COMPOSICIONES;
    if (currentList.length <= 1) {
      notify(
        'Debe permanecer al menos una composición en la biblioteca de partituras.',
        'alerta'
      );
      return;
    }
    const resolvedId = resolveId(id);
    const target = currentList.find((c) => c.id === id || c.id === resolvedId);
    if (!target) return;
    const nextDb = appendActivity(
      {
        ...db,
        composiciones: currentList.filter((c) => c.id !== id && c.id !== resolvedId),
      },
      'Creación de Partituras',
      `Eliminó la partitura "${target.titulo}"`,
      'alerta'
    );
    persistLocalFallback(nextDb);
    notify(`Partitura "${target.titulo}" eliminada.`, 'info');

    if (backendMode === 'neon' && UUID_REGEX.test(resolvedId)) {
      runServerSync(() => compositionsApi.remove(resolvedId), 'Error al eliminar partitura');
    }
  };

  // BACKUPS & SEGURIDAD
  const createBackup = (
    nombre: string,
    tipo: 'Manual' | 'Automático' = 'Manual'
  ): RespaldoSistema => {
    const rawSnapshot = JSON.stringify({
      ...db,
      respaldos: [],
    });
    const sizeKb = Number((new Blob([rawSnapshot]).size / 1024).toFixed(1));
    const tempId = `bkp-${Date.now()}`;
    const newBkp: RespaldoSistema = {
      id: tempId,
      nombre: nombre || `Respaldo ${tipo} — ${new Date().toLocaleDateString('es-ES')}`,
      tipo,
      fecha: new Date().toLocaleString('es-ES'),
      autor: currentUser?.nombre || 'Sistema MBM',
      tamanoKb: sizeKb,
      incluyeMultimedia: db.configuracion.incluirMultimediaEnBackup,
      resumen: {
        bandas: db.bandas.length,
        estudiantes: db.estudiantes.length,
        instrumentos: db.instrumentos.length,
        coreografias: db.coreografias.length,
        ensayos: db.ensayos.length,
        archivos: db.archivosMusicales.length,
      },
      snapshotJson: rawSnapshot,
    };
    const nextDb = appendActivity(
      { ...db, respaldos: [newBkp, ...db.respaldos] },
      'Backups',
      `Generó copia de seguridad "${newBkp.nombre}" (${sizeKb} KB)`,
      'exito'
    );
    persistLocalFallback(nextDb);
    notify(`Copia de seguridad "${newBkp.nombre}" creada con éxito.`);

    if (backendMode === 'neon') {
      runServerSync(async () => {
        const res = await systemApi.createBackup(newBkp.nombre, tipo);
        idMapRef.current.set(tempId, res.data.id);
        setDb((prev) => ({
          ...prev,
          respaldos: prev.respaldos.map((b) => (b.id === tempId ? res.data : b)),
        }));
      }, 'Error al crear respaldo');
    }

    return newBkp;
  };

  const restoreBackupData = (backupData: DatabaseState, sourceName: string) => {
    if (currentUser?.rol !== 'Administrador') {
      notify('Solo un Administrador autorizado puede restaurar la base de datos.', 'alerta');
      return;
    }
    const merged: DatabaseState = {
      ...backupData,
      respaldos: db.respaldos,
    };
    const nextDb = appendActivity(
      merged,
      'Backups',
      `Restauró el sistema desde el respaldo "${sourceName}"`,
      'alerta'
    );
    persistLocalFallback(nextDb);
    notify(`Sistema restaurado exitosamente desde "${sourceName}".`, 'exito');

    if (backendMode === 'neon') {
      runServerSync(async () => {
        const res = await systemApi.restoreBackupFromJson(backupData, sourceName);
        setDb(res.data);
      }, 'Error al restaurar respaldo en Neon');
    }
  };

  const deleteBackup = (id: string) => {
    if (currentUser?.rol !== 'Administrador') {
      notify('Solo un Administrador autorizado puede eliminar respaldos.', 'alerta');
      return;
    }
    const nextDb = appendActivity(
      { ...db, respaldos: db.respaldos.filter((b) => b.id !== id) },
      'Backups',
      'Eliminó un archivo de respaldo histórico',
      'info'
    );
    persistLocalFallback(nextDb);
    notify('Registro de respaldo eliminado.', 'info');

    if (backendMode === 'neon') {
      const realId = resolveId(id);
      if (UUID_REGEX.test(realId)) {
        runServerSync(() => systemApi.deleteBackup(realId), 'Error al eliminar respaldo');
      }
    }
  };

  // CONFIGURACIÓN Y USUARIOS
  const updateConfiguracion = (patch: Partial<ConfiguracionSistema>) => {
    if (currentUser?.rol !== 'Administrador') {
      notify('Solo un Administrador autorizado puede modificar la configuración del sistema.', 'alerta');
      return;
    }
    const nextDb = appendActivity(
      { ...db, configuracion: { ...db.configuracion, ...patch } },
      'Configuración',
      'Actualizó preferencias generales del sistema',
      'info'
    );
    persistLocalFallback(nextDb);
    notify('Configuración guardada.', 'exito');

    if (backendMode === 'neon') {
      runServerSync(async () => {
        const res = await systemApi.updateConfig(patch);
        setDb((prev) => ({ ...prev, configuracion: res.data }));
      }, 'Error al actualizar configuración');
    }
  };

  const saveUserByAdmin = async (
    usrData: Omit<User, 'id' | 'creadoEn' | 'ultimoAcceso' | 'password'> & {
      id?: string;
      password?: string;
    }
  ): Promise<{ ok: boolean; error?: string }> => {
    if (currentUser?.rol !== 'Administrador') {
      const msg = 'Solo un Administrador autorizado puede gestionar usuarios y roles.';
      notify(msg, 'alerta');
      return { ok: false, error: msg };
    }

    const nameCheck = validateFullName(usrData.nombre);
    if (!nameCheck.valid) return { ok: false, error: nameCheck.error };
    const nickCheck = validateNickname(usrData.nickname || '');
    if (!nickCheck.valid) return { ok: false, error: nickCheck.error };
    const emailCheck = validateEmail(usrData.email);
    if (!emailCheck.valid) return { ok: false, error: emailCheck.error };
    const cargoCheck = validateCargo(usrData.cargo);
    if (!cargoCheck.valid) return { ok: false, error: cargoCheck.error };

    const isEdit = Boolean(usrData.id);
    const tempId = usrData.id || `usr-${Date.now()}`;
    const existing = db.usuarios.find((u) => u.id === tempId);

    if (isEdit && currentUser.id === tempId && usrData.rol !== currentUser.rol) {
      return { ok: false, error: 'No puedes modificar tu propio rol para alterar privilegios.' };
    }
    if (isEdit && currentUser.id === tempId && usrData.activo === false) {
      return { ok: false, error: 'No puedes desactivar tu propia cuenta en sesión.' };
    }

    if (
      db.usuarios.some(
        (u) => u.id !== tempId && u.email.toLowerCase() === emailCheck.normalized
      )
    ) {
      return { ok: false, error: 'Ya existe un usuario con ese correo electrónico.' };
    }
    if (
      db.usuarios.some(
        (u) => u.id !== tempId && (u.nickname || '').toLowerCase() === nickCheck.normalized
      )
    ) {
      return { ok: false, error: 'Este nickname ya está en uso por otro usuario.' };
    }

    const cleanUsrData = {
      ...usrData,
      nombre: nameCheck.normalized,
      nickname: nickCheck.normalized,
      email: emailCheck.normalized,
      cargo: cargoCheck.normalized,
    };

    if (backendMode === 'neon') {
      const realId = resolveId(tempId);
      try {
        setServerSyncStatus('guardando');
        const { id: _ignored, ...payload } = cleanUsrData;
        const res =
          isEdit && UUID_REGEX.test(realId)
            ? await systemApi.updateUser(realId, payload)
            : await systemApi.createUser({
                ...payload,
                password: payload.password || 'Band2026!',
              });
        setDb((prev) => ({
          ...prev,
          usuarios: isEdit
            ? prev.usuarios.map((u) => (u.id === tempId || u.id === res.data.id ? res.data : u))
            : [...prev.usuarios, res.data],
        }));
        if (currentUser.id === res.data.id) setCurrentUser(res.data);
        setServerSyncStatus('sincronizado');
        setLastSavedAt(new Date().toLocaleTimeString('es-ES'));
        notify(`Usuario "${res.data.nombre}" guardado correctamente.`);
        return { ok: true };
      } catch (err) {
        setServerSyncStatus('sincronizado');
        const msg = err instanceof Error ? err.message : 'Error al guardar usuario';
        return { ok: false, error: msg };
      }
    }

    const record: User = {
      ...cleanUsrData,
      id: tempId,
      creadoEn: existing?.creadoEn || new Date().toISOString().slice(0, 10),
      ultimoAcceso: existing?.ultimoAcceso || 'Nunca',
    };
    const nextUsers = isEdit
      ? db.usuarios.map((u) => (u.id === tempId ? record : u))
      : [...db.usuarios, record];
    const nextDb = appendActivity(
      { ...db, usuarios: nextUsers },
      'Usuarios',
      `${isEdit ? 'Actualizó' : 'Creó'} usuario ${record.nombre} (${record.rol})`,
      'exito'
    );
    persistLocalFallback(nextDb);
    if (currentUser?.id === tempId) setCurrentUser(record);
    notify(`Usuario "${record.nombre}" guardado correctamente.`);
    return { ok: true };
  };

  const deleteUserByAdmin = (id: string) => {
    if (currentUser?.rol !== 'Administrador') {
      notify('Solo un Administrador autorizado puede eliminar usuarios.', 'alerta');
      return;
    }
    if (currentUser?.id === id) {
      notify('No puedes eliminar tu propia cuenta en sesión.', 'alerta');
      return;
    }
    const nextDb = appendActivity(
      { ...db, usuarios: db.usuarios.filter((u) => u.id !== id) },
      'Usuarios',
      'Eliminó una cuenta de usuario',
      'alerta'
    );
    persistLocalFallback(nextDb);
    notify('Usuario eliminado.', 'info');

    if (backendMode === 'neon') {
      const realId = resolveId(id);
      if (UUID_REGEX.test(realId)) {
        runServerSync(() => systemApi.deleteUser(realId), 'Error al eliminar usuario');
      }
    }
  };

  const updateRolePermissionMatrix = (
    rol: RoleType,
    patch: Partial<RolePermissionMatrix>
  ) => {
    if (currentUser?.rol !== 'Administrador') {
      notify('Solo un Administrador autorizado puede modificar permisos.', 'alerta');
      return;
    }
    const nextRoles = db.permisosRoles.map((r) => (r.rol === rol ? { ...r, ...patch } : r));
    const nextDb = appendActivity(
      { ...db, permisosRoles: nextRoles },
      'Seguridad',
      `Actualizó matriz de permisos del rol ${rol}`,
      'info'
    );
    persistLocalFallback(nextDb);
    notify(`Permisos del rol ${rol} actualizados.`);

    if (backendMode === 'neon') {
      runServerSync(async () => {
        const res = await systemApi.updateRolePermissions(rol, patch);
        setDb((prev) => ({
          ...prev,
          permisosRoles: prev.permisosRoles.map((r) => (r.rol === rol ? res.data : r)),
        }));
      }, 'Error al actualizar permisos');
    }
  };

  return (
    <AppContext.Provider
      value={{
        db,
        currentUser,
        authLoading,
        backendMode,
        activeModule,
        setActiveModule,
        selectedBandaId,
        setSelectedBandaId,
        currentPermissions,
        serverSyncStatus,
        lastSavedAt,
        toasts,
        notify,
        dismissToast,
        login,
        registerAccount,
        logout,
        requestPasswordRecovery,
        resetPasswordWithCode,
        updateUserProfile,
        changeUserPassword,
        saveBanda,
        deleteBanda,
        saveEstudiante,
        deleteEstudiante,
        saveInstrumento,
        returnInstrumento,
        deleteInstrumento,
        saveArchivoMusical,
        deleteArchivoMusical,
        saveCoreografia,
        duplicateCoreografia,
        deleteCoreografia,
        saveEnsayo,
        deleteEnsayo,
        saveAsistenciaEnsayo,
        saveEvento,
        deleteEvento,
        saveRepertorio,
        deleteRepertorio,
        saveComposicion,
        duplicateComposicion,
        deleteComposicion,
        createBackup,
        restoreBackupData,
        deleteBackup,
        updateConfiguracion,
        saveUserByAdmin,
        deleteUserByAdmin,
        updateRolePermissionMatrix,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider');
  return ctx;
};
