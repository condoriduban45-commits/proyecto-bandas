import React, { useState } from 'react';
import {
  Settings,
  UserCircle,
  Lock,
  Shield,
  Sliders,
  HardDrive,
  Upload,
  Plus,
  Trash2,
  Edit3,
  Check,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { RolePermissionMatrix, RoleType, User } from '../types';
export const ConfiguracionModule: React.FC = () => {
  const {
    db,
    currentUser,
    backendMode,
    currentPermissions,
    updateUserProfile,
    changeUserPassword,
    updateConfiguracion,
    saveUserByAdmin,
    deleteUserByAdmin,
    updateRolePermissionMatrix,
    quickLoginByRole,
  } = useApp();
  const [activeTab, setActiveTab] = useState<'perfil' | 'app' | 'usuarios' | 'roles'>('perfil');
  // Profile form
  const [profileForm, setProfileForm] = useState({
    nombre: currentUser?.nombre || '',
    cargo: currentUser?.cargo || '',
    institucion: currentUser?.institucion || '',
    telefono: currentUser?.telefono || '',
    biografia: currentUser?.biografia || '',
    avatar: currentUser?.avatar || 'AV',
  });
  // Password form
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [pwdMsg, setPwdMsg] = useState<{ ok: boolean; text: string } | null>(null);
  // User Admin modal
  const [showUserModal, setShowUserModal] = useState(false);
  const [userForm, setUserForm] = useState<
    Omit<User, 'id' | 'creadoEn' | 'ultimoAcceso' | 'password'> & {
      id?: string;
      password?: string;
    }
  >({
    nombre: '',
    email: '',
    password: 'Band2026!',
    rol: 'Instructor',
    cargo: 'Instructor de Sección',
    institucion: 'Colegio Nacional San Andrés',
    telefono: '+591 700-00000',
    avatar: 'IN',
    biografia: '',
    activo: true,
  });
  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserProfile(profileForm);
  };
  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProfileForm((prev) => ({ ...prev, avatar: reader.result as string }));
        updateUserProfile({ avatar: reader.result as string });
      }
    };
    reader.readAsDataURL(file);
  };
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPwd.length < 6) {
      setPwdMsg({ ok: false, text: 'La nueva contraseña debe tener mínimo 6 caracteres.' });
      return;
    }
    const res = await changeUserPassword(currentPwd, newPwd);
    if (!res.ok) {
      setPwdMsg({ ok: false, text: res.error || 'Error al cambiar contraseña.' });
      return;
    }
    setCurrentPwd('');
    setNewPwd('');
    setPwdMsg({ ok: true, text: 'Contraseña actualizada correctamente.' });
  };
  const handleSaveUserModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userForm.nombre.trim() || !userForm.email.trim()) return;
    saveUserByAdmin(userForm);
    setShowUserModal(false);
  };
  const storageSizeKb = Number(
    (new Blob([JSON.stringify(db)]).size / 1024).toFixed(1)
  );
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#0A1628] border border-slate-800 rounded-2xl p-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-sky-400">
            Módulo 14 • Preferencias, Perfil y Control de Acceso
          </span>
          <h2 className="text-2xl font-extrabold text-white mt-1 flex items-center gap-2.5">
            <Settings className="w-6 h-6 text-sky-400" />
            Configuración General y Administración de Usuarios
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Personaliza tu perfil, fotografía, contraseña, parámetros técnicos del campo, usuarios registrados y matriz de permisos por rol.
          </p>
        </div>
        {/* Role Quick Switcher only in offline local demo mode */}
        {backendMode === 'local' && (
          <div className="flex items-center gap-2 bg-[#060D1A] border border-slate-800 rounded-xl p-2 text-xs">
            <span className="text-slate-400 font-semibold px-2">Simular Rol:</span>
            {(['Administrador', 'Instructor', 'Asistente'] as RoleType[]).map((r) => (
              <button
                key={r}
                onClick={() => quickLoginByRole(r)}
                className={`px-3 py-1.5 rounded-lg font-bold transition ${
                  currentUser?.rol === r
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        )}
      </div>
      {/* Sub-Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'perfil', label: 'Perfil y Contraseña', icon: UserCircle },
          { id: 'app', label: 'Preferencias y Almacenamiento', icon: Sliders },
          { id: 'usuarios', label: `Administración de Usuarios (${db.usuarios.length})`, icon: Shield },
          { id: 'roles', label: 'Matriz de Roles y Permisos', icon: Lock },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as typeof activeTab)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold border flex items-center gap-2 transition ${                active                  ? 'bg-sky-500 text-slate-950 border-sky-400'                  : 'bg-[#0A1628] text-slate-300 border-slate-800 hover:border-slate-700'              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>
      {/* TAB 1: PERFIL Y CONTRASEÑA */}
      {activeTab === 'perfil' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleProfileSave}
            className="lg:col-span-7 rounded-2xl bg-[#0A1628] border border-slate-800 p-6 space-y-4 text-xs"
          >
            <h3 className="text-base font-extrabold text-white border-b border-slate-800 pb-3">
              Editar Perfil de Instructor y Fotografía
            </h3>
            <div className="flex items-center gap-4">
              {profileForm.avatar.startsWith('data:image') ? (
                <img
                  src={profileForm.avatar}
                  alt="Avatar"
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-sky-400"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-sky-400 to-blue-700 flex items-center justify-center text-xl font-black text-white">
                  {profileForm.avatar}
                </div>
              )}
              <div>
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold cursor-pointer border border-slate-700">
                  <Upload className="w-4 h-4" />
                  Cambiar Fotografía de Perfil
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </label>
                <p className="text-[11px] text-slate-400 mt-1">
                  Rol actual: <strong className="text-sky-400">{currentUser?.rol}</strong> ({currentUser?.email})
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-300 mb-1">Nombre Completo</label>
                <input
                  type="text"
                  value={profileForm.nombre}
                  onChange={(e) => setProfileForm({ ...profileForm, nombre: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Cargo / Especialidad</label>
                <input
                  type="text"
                  value={profileForm.cargo}
                  onChange={(e) => setProfileForm({ ...profileForm, cargo: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-300 mb-1">Institución Educativa</label>
                <input
                  type="text"
                  value={profileForm.institucion}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, institucion: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Teléfono</label>
                <input
                  type="text"
                  value={profileForm.telefono}
                  onChange={(e) => setProfileForm({ ...profileForm, telefono: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-300 mb-1">Biografía Profesional</label>
              <textarea
                rows={3}
                value={profileForm.biografia}
                onChange={(e) => setProfileForm({ ...profileForm, biografia: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold"
            >
              Guardar Cambios del Perfil
            </button>
          </form>
          {/* Change Password Card */}
          <form
            onSubmit={handlePasswordSubmit}
            className="lg:col-span-5 rounded-2xl bg-[#0A1628] border border-slate-800 p-6 space-y-4 text-xs self-start"
          >
            <h3 className="text-base font-extrabold text-white border-b border-slate-800 pb-3 flex items-center gap-2">
              <Lock className="w-4 h-4 text-sky-400" />
              Cambiar Contraseña de Acceso
            </h3>
            {pwdMsg && (
              <div
                className={`p-3 rounded-xl border ${
                  pwdMsg.ok
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                }`}
              >
                {pwdMsg.text}
              </div>
            )}
            <div>
              <label className="block font-bold text-slate-300 mb-1">
                Contraseña Actual (Demo: {currentUser?.password})
              </label>
              <input
                type="password"
                required
                value={currentPwd}
                onChange={(e) => setCurrentPwd(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-300 mb-1">
                Nueva Contraseña (mínimo 6 caracteres)
              </label>
              <input
                type="password"
                required
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold"
            >
              Actualizar Contraseña
            </button>
          </form>
        </div>
      )}
      {/* TAB 2: PREFERENCIAS DE APLICACIÓN Y ALMACENAMIENTO */}
      {activeTab === 'app' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          <div className="rounded-2xl bg-[#0A1628] border border-slate-800 p-6 space-y-4">
            <h3 className="text-base font-extrabold text-white border-b border-slate-800 pb-3">
              Preferencias Técnicas del Estudio y Aplicación
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Unidad de Medida de Campo
                </label>
                <select
                  value={db.configuracion.unidadMedidaCampo}
                  onChange={(e) =>
                    updateConfiguracion({
                      unidadMedidaCampo: e.target.value as 'yardas' | 'metros',
                    })
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                >
                  <option value="yardas">Yardas Reglamentarias (NCAA / DCI)</option>
                  <option value="metros">Sistema Métrico (Metros)</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Tamaño de Paso Estándar
                </label>
                <select
                  value={db.configuracion.tamanoPasoEstandar}
                  onChange={(e) =>
                    updateConfiguracion({
                      tamanoPasoEstandar: e.target.value as '8-a-5' | '6-a-5',
                    })
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                >
                  <option value="8-a-5">8-a-5 (57.15 cm por paso)</option>
                  <option value="6-a-5">6-a-5 (76.20 cm por paso)</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Institución Principal
                </label>
                <input
                  type="text"
                  value={db.configuracion.institucionPrincipal}
                  onChange={(e) =>
                    updateConfiguracion({ institucionPrincipal: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Ciclo Escolar</label>
                <input
                  type="text"
                  value={db.configuracion.cicloEscolar}
                  onChange={(e) => updateConfiguracion({ cicloEscolar: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                />
              </div>
            </div>
          </div>
          <div className="rounded-2xl bg-[#0A1628] border border-slate-800 p-6 space-y-4">
            <h3 className="text-base font-extrabold text-white border-b border-slate-800 pb-3 flex items-center gap-2">
              <HardDrive className="w-5 h-5 text-sky-400" />
              Gestión de Almacenamiento y Persistencia
            </h3>
            <div className="p-4 rounded-xl bg-[#060D1A] border border-slate-800">
              <div className="flex justify-between mb-1.5">
                <span className="font-bold text-white">Uso actual de Base de Datos + Multimedia</span>
                <span className="font-mono text-sky-400">{storageSizeKb} KB / 128,000 KB</span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-sky-400 to-emerald-400"
                  style={{ width: `${Math.max(4, Math.min(100, (storageSizeKb / 5000) * 100))}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                {backendMode === 'neon'
                  ? 'Sincronización activa con PostgreSQL en Neon mediante API REST y Prisma ORM.'
                  : 'Sincronización local en almacenamiento del navegador (modo offline).'}
              </p>
            </div>
          </div>
        </div>
      )}
      {/* TAB 3: ADMINISTRACIÓN DE USUARIOS */}
      {activeTab === 'usuarios' && (
        <div className="rounded-2xl bg-[#0A1628] border border-slate-800 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-extrabold text-white">
                Cuentas de Usuarios Registradas
              </h3>
              <p className="text-xs text-slate-400">
                Gestiona instructores, administradores y asistentes con acceso al sistema
              </p>
            </div>
            {currentPermissions.administrarUsuarios && (
              <button
                onClick={() => {
                  setUserForm({
                    nombre: '',
                    email: '',
                    password: 'Band2026!',
                    rol: 'Instructor',
                    cargo: 'Instructor Musical',
                    institucion: 'Colegio Nacional San Andrés',
                    telefono: '+591 700-00000',
                    avatar: 'MB',
                    biografia: '',
                    activo: true,
                  });
                  setShowUserModal(true);
                }}
                className="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 font-bold text-xs flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Nuevo Usuario
              </button>
            )}
          </div>
          <div className="space-y-3 text-xs">
            {db.usuarios.map((u) => (
              <div
                key={u.id}
                className="p-4 rounded-xl bg-[#060D1A] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center font-bold text-sky-300">
                    {u.avatar.slice(0, 2)}
                  </div>
                  <div>
                    <div className="font-bold text-white flex items-center gap-2">
                      {u.nombre}
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-sky-500/15 text-sky-300 border border-sky-500/30">
                        {u.rol}
                      </span>
                    </div>
                    <div className="text-slate-400">
                      {u.email} • {u.cargo} ({u.institucion})
                    </div>
                  </div>
                </div>
                {currentPermissions.administrarUsuarios && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setUserForm({ ...u });
                        setShowUserModal(true);
                      }}
                      className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    {currentUser?.id !== u.id && (
                      <button
                        onClick={() => deleteUserByAdmin(u.id)}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-rose-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      {/* TAB 4: MATRIZ DE ROLES Y PERMISOS */}
      {activeTab === 'roles' && (
        <div className="rounded-2xl bg-[#0A1628] border border-slate-800 p-6 overflow-x-auto">
          <h3 className="text-base font-extrabold text-white mb-1">
            Matriz de Roles y Permisos del Sistema (RBAC)
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Haz clic en cualquier casilla para activar o restringir permisos por rol en tiempo real.
          </p>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#060D1A] text-slate-400 border-b border-slate-800">
                <th className="py-3 px-4">Permiso / Operación</th>
                {db.permisosRoles.map((r) => (
                  <th key={r.rol} className="py-3 px-4 text-center text-sky-300 font-extrabold">
                    {r.rol}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {(
                [
                  { key: 'crearBandas', label: 'Crear y editar bandas estudiantiles' },
                  { key: 'eliminarBandas', label: 'Eliminar bandas registradas' },
                  { key: 'gestionarEstudiantes', label: 'Registrar y editar estudiantes' },
                  { key: 'gestionarInstrumentos', label: 'Gestionar inventario de instrumentos' },
                  { key: 'subirBiblioteca', label: 'Subir audios y partituras a la biblioteca' },
                  { key: 'editarCoreografias', label: 'Diseñar y mover integrantes en coreografías' },
                  { key: 'planificarEnsayos', label: 'Programar ensayos en calendario' },
                  { key: 'tomarAsistencia', label: 'Registrar planillas de asistencia' },
                  { key: 'gestionarEventos', label: 'Crear y editar presentaciones / eventos' },
                  { key: 'exportarReportes', label: 'Descargar reportes en PDF y Excel' },
                  { key: 'crearBackups', label: 'Generar respaldos manuales' },
                  { key: 'restaurarBackups', label: 'Restaurar respaldos del sistema' },
                  { key: 'administrarUsuarios', label: 'Administrar cuentas de usuarios y roles' },
                ] as Array<{ key: keyof RolePermissionMatrix; label: string }>
              ).map((row) => (
                <tr key={row.key} className="hover:bg-slate-900/50">
                  <td className="py-2.5 px-4 font-semibold text-slate-200">{row.label}</td>
                  {db.permisosRoles.map((r) => {
                    const enabled = Boolean(r[row.key]);
                    return (
                      <td key={r.rol} className="py-2.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            updateRolePermissionMatrix(r.rol, { [row.key]: !enabled })
                          }
                          className={`w-7 h-7 rounded-lg inline-flex items-center justify-center border transition ${                            enabled                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'                              : 'bg-slate-900 border-slate-700 text-slate-500'                          }`}
                        >
                          {enabled ? <Check className="w-4 h-4" /> : <X className="w-3.5 h-3.5" />}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {/* Modal Usuario */}
      {showUserModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <h3 className="text-base font-extrabold text-white">
                {userForm.id ? 'Editar Usuario' : 'Registrar Nuevo Usuario'}
              </h3>
              <button
                onClick={() => setShowUserModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveUserModal} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1">Nombre Completo *</label>
                <input
                  type="text"
                  required
                  value={userForm.nombre}
                  onChange={(e) => setUserForm({ ...userForm, nombre: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Correo Electrónico *</label>
                <input
                  type="email"
                  required
                  value={userForm.email}
                  onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  {userForm.id ? 'Nueva Contraseña (opcional)' : 'Contraseña Inicial *'}
                </label>
                <input
                  type="password"
                  required={!userForm.id}
                  minLength={6}
                  value={userForm.password || ''}
                  onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                  placeholder={userForm.id ? 'Dejar vacío para mantener la actual' : 'Mínimo 6 caracteres'}
                  className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Rol *</label>
                  <select
                    value={userForm.rol}
                    onChange={(e) =>
                      setUserForm({ ...userForm, rol: e.target.value as RoleType })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  >
                    <option value="Administrador">Administrador</option>
                    <option value="Instructor">Instructor</option>
                    <option value="Asistente">Asistente</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Cargo</label>
                  <input
                    type="text"
                    value={userForm.cargo}
                    onChange={(e) => setUserForm({ ...userForm, cargo: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowUserModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 font-bold"
                >
                  Guardar Usuario
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
