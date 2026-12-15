import React, { useEffect, useState } from 'react';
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
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { RoleType, User } from '../types';
import {
  CARGOS_CONTROLADOS,
  validateCargo,
  validateDescriptiveText,
  validateEmail,
  validateFullName,
  validateNickname,
} from '../utils/validationRules';

interface ConfiguracionModuleProps {
  view?: 'perfil' | 'configuracion';
}

export const ConfiguracionModule: React.FC<ConfiguracionModuleProps> = ({
  view = 'configuracion',
}) => {
  const {
    db,
    currentUser,
    backendMode,
    updateUserProfile,
    changeUserPassword,
    updateConfiguracion,
    saveUserByAdmin,
    deleteUserByAdmin,
  } = useApp();

  const isAdmin = currentUser?.rol === 'Administrador';
  const [activeTab, setActiveTab] = useState<'app' | 'usuarios'>('app');

  const resolveCargoOption = (cargoValue: string) => {
    const found = CARGOS_CONTROLADOS.find((c) => c === cargoValue);
    return found ? { option: found, custom: '' } : { option: 'Otro', custom: cargoValue };
  };

  const initialCargo = resolveCargoOption(currentUser?.cargo || '');
  const [profileForm, setProfileForm] = useState({
    nombre: currentUser?.nombre || '',
    nickname: currentUser?.nickname || '',
    cargoOption: initialCargo.option,
    cargoCustom: initialCargo.custom,
    institucion: currentUser?.institucion || '',
    telefono: currentUser?.telefono || '',
    biografia: currentUser?.biografia || '',
    avatar: currentUser?.avatar || 'AV',
  });
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSaved, setProfileSaved] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser) return;
    const resolved = resolveCargoOption(currentUser.cargo || '');
    setProfileForm({
      nombre: currentUser.nombre || '',
      nickname: currentUser.nickname || '',
      cargoOption: resolved.option,
      cargoCustom: resolved.custom,
      institucion: currentUser.institucion || '',
      telefono: currentUser.telefono || '',
      biografia: currentUser.biografia || '',
      avatar: currentUser.avatar || 'AV',
    });
  }, [currentUser?.id]);

  // Password form
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [pwdMsg, setPwdMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // User Admin modal
  const [showUserModal, setShowUserModal] = useState(false);
  const [userModalError, setUserModalError] = useState<string | null>(null);
  const [userForm, setUserForm] = useState<
    Omit<User, 'id' | 'creadoEn' | 'ultimoAcceso' | 'password'> & {
      id?: string;
      password?: string;
      cargoOption?: string;
      cargoCustom?: string;
    }
  >({
    nombre: '',
    nickname: '',
    email: '',
    password: '',
    rol: 'Instructor',
    cargo: CARGOS_CONTROLADOS[2],
    cargoOption: CARGOS_CONTROLADOS[2],
    cargoCustom: '',
    institucion: 'Colegio Nacional San Andrés',
    telefono: '',
    avatar: 'MB',
    biografia: '',
    activo: true,
  });

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSaved(null);

    const nameCheck = validateFullName(profileForm.nombre);
    if (!nameCheck.valid) {
      setProfileError(nameCheck.error || 'Nombre y apellido inválidos.');
      return;
    }
    const nickCheck = validateNickname(profileForm.nickname);
    if (!nickCheck.valid) {
      setProfileError(nickCheck.error || 'Nickname inválido.');
      return;
    }
    const cargoValue =
      profileForm.cargoOption === 'Otro' ? profileForm.cargoCustom : profileForm.cargoOption;
    const cargoCheck = validateCargo(cargoValue);
    if (!cargoCheck.valid) {
      setProfileError(cargoCheck.error || 'Cargo inválido.');
      return;
    }
    if (profileForm.institucion.trim()) {
      const instCheck = validateDescriptiveText(
        profileForm.institucion,
        'Institución educativa',
        3,
        160
      );
      if (!instCheck.valid) {
        setProfileError(instCheck.error || 'Institución inválida.');
        return;
      }
    }

    const res = await updateUserProfile({
      nombre: nameCheck.normalized,
      nickname: nickCheck.normalized,
      cargo: cargoCheck.normalized,
      institucion: profileForm.institucion.trim(),
      telefono: profileForm.telefono.trim(),
      biografia: profileForm.biografia,
      avatar: profileForm.avatar,
    });
    if (!res.ok) {
      setProfileError(res.error || 'No se pudo actualizar el perfil.');
      return;
    }
    setProfileSaved('Perfil actualizado correctamente.');
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const nextAvatar = reader.result as string;
        setProfileForm((prev) => ({ ...prev, avatar: nextAvatar }));
        void updateUserProfile({ avatar: nextAvatar });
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

  const handleSaveUserModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserModalError(null);

    const nameCheck = validateFullName(userForm.nombre);
    if (!nameCheck.valid) {
      setUserModalError(nameCheck.error || 'Nombre y apellido inválidos.');
      return;
    }
    const nickCheck = validateNickname(userForm.nickname || '');
    if (!nickCheck.valid) {
      setUserModalError(nickCheck.error || 'Nickname inválido.');
      return;
    }
    const emailCheck = validateEmail(userForm.email);
    if (!emailCheck.valid) {
      setUserModalError(emailCheck.error || 'Correo inválido.');
      return;
    }
    const cargoValue =
      userForm.cargoOption === 'Otro'
        ? userForm.cargoCustom || ''
        : userForm.cargoOption || userForm.cargo;
    const cargoCheck = validateCargo(cargoValue);
    if (!cargoCheck.valid) {
      setUserModalError(cargoCheck.error || 'Cargo inválido.');
      return;
    }
    if (!userForm.id && (!userForm.password || userForm.password.length < 6)) {
      setUserModalError('La contraseña inicial debe tener al menos 6 caracteres.');
      return;
    }
    if (userForm.id && userForm.password && userForm.password.length < 6) {
      setUserModalError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }

    const { cargoOption: _opt, cargoCustom: _cust, ...payload } = userForm;
    const res = await saveUserByAdmin({
      ...payload,
      nombre: nameCheck.normalized,
      nickname: nickCheck.normalized,
      email: emailCheck.normalized,
      cargo: cargoCheck.normalized,
    });
    if (!res.ok) {
      setUserModalError(res.error || 'No se pudo guardar el usuario.');
      return;
    }
    setShowUserModal(false);
  };

  const storageSizeKb = Number((new Blob([JSON.stringify(db)]).size / 1024).toFixed(1));

  if (view === 'perfil') {
    return (
      <div className="space-y-5">
        <div className="bg-[#0A1628] border border-slate-800 rounded-2xl p-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-white flex items-center gap-2.5">
              <UserCircle className="w-5 h-5 text-sky-400" />
              Mi Perfil y Seguridad
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Rol asignado: <strong className="text-sky-300">{currentUser?.rol}</strong> ({currentUser?.email})
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleProfileSave}
            className="lg:col-span-7 rounded-2xl bg-[#0A1628] border border-slate-800 p-5 space-y-4 text-xs"
          >
            <div className="flex items-center gap-4 border-b border-slate-800 pb-4">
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
                  El rol únicamente puede ser asignado por un Administrador autorizado.
                </p>
              </div>
            </div>

            {profileError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 font-medium">
                {profileError}
              </div>
            )}
            {profileSaved && (
              <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 font-medium">
                {profileSaved}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-300 mb-1">Nombre y Apellido *</label>
                <input
                  type="text"
                  required
                  value={profileForm.nombre}
                  onChange={(e) => setProfileForm({ ...profileForm, nombre: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Nickname (único) *</label>
                <input
                  type="text"
                  required
                  value={profileForm.nickname}
                  onChange={(e) => setProfileForm({ ...profileForm, nickname: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-300 mb-1">Cargo *</label>
                <select
                  value={profileForm.cargoOption}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, cargoOption: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                >
                  {CARGOS_CONTROLADOS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="Otro">Otro cargo...</option>
                </select>
              </div>
              {profileForm.cargoOption === 'Otro' ? (
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Especificar Cargo *</label>
                  <input
                    type="text"
                    required
                    value={profileForm.cargoCustom}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, cargoCustom: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
              ) : (
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Teléfono</label>
                  <input
                    type="text"
                    value={profileForm.telefono}
                    onChange={(e) => setProfileForm({ ...profileForm, telefono: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
              )}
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
              {profileForm.cargoOption === 'Otro' && (
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Teléfono</label>
                  <input
                    type="text"
                    value={profileForm.telefono}
                    onChange={(e) => setProfileForm({ ...profileForm, telefono: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
              )}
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

          <form
            onSubmit={handlePasswordSubmit}
            className="lg:col-span-5 rounded-2xl bg-[#0A1628] border border-slate-800 p-5 space-y-4 text-xs self-start"
          >
            <h3 className="text-base font-extrabold text-white border-b border-slate-800 pb-3 flex items-center gap-2">
              <Lock className="w-4 h-4 text-sky-400" />
              Cambiar Contraseña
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
              <label className="block font-bold text-slate-300 mb-1">Contraseña Actual</label>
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
                minLength={6}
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
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[#0A1628] border border-slate-800 rounded-2xl p-5">
        <h2 className="text-xl font-extrabold text-white flex items-center gap-2.5">
          <Settings className="w-5 h-5 text-sky-400" />
          Configuración del Sistema
        </h2>
      </div>

      {/* Sub-Navigation Tabs (sin apartado duplicado de perfil ni matriz independiente de roles) */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setActiveTab('app')}
          className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 transition ${
            activeTab === 'app'
              ? 'bg-sky-500 text-slate-950 border-sky-400'
              : 'bg-[#0A1628] text-slate-300 border-slate-800 hover:border-slate-700'
          }`}
        >
          <Sliders className="w-4 h-4" />
          Preferencias y Almacenamiento
        </button>
        {isAdmin && (
          <button
            onClick={() => setActiveTab('usuarios')}
            className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 transition ${
              activeTab === 'usuarios'
                ? 'bg-sky-500 text-slate-950 border-sky-400'
                : 'bg-[#0A1628] text-slate-300 border-slate-800 hover:border-slate-700'
            }`}
          >
            <Shield className="w-4 h-4" />
            Administración de Usuarios ({db.usuarios.length})
          </button>
        )}
      </div>

      {/* TAB 1: PREFERENCIAS DE APLICACIÓN Y ALMACENAMIENTO */}
      {activeTab === 'app' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div className="rounded-2xl bg-[#0A1628] border border-slate-800 p-5 space-y-4">
            <h3 className="text-base font-extrabold text-white border-b border-slate-800 pb-3">
              Preferencias Técnicas del Estudio
            </h3>
            {!isAdmin && (
              <p className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
                Solo el Administrador puede modificar la configuración global del sistema.
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Unidad de Medida de Campo
                </label>
                <select
                  disabled={!isAdmin}
                  value={db.configuracion.unidadMedidaCampo}
                  onChange={(e) =>
                    updateConfiguracion({
                      unidadMedidaCampo: e.target.value as 'yardas' | 'metros',
                    })
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white disabled:opacity-60"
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
                  disabled={!isAdmin}
                  value={db.configuracion.tamanoPasoEstandar}
                  onChange={(e) =>
                    updateConfiguracion({
                      tamanoPasoEstandar: e.target.value as '8-a-5' | '6-a-5',
                    })
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white disabled:opacity-60"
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
                  disabled={!isAdmin}
                  value={db.configuracion.institucionPrincipal}
                  onChange={(e) =>
                    updateConfiguracion({ institucionPrincipal: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Ciclo Escolar</label>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={db.configuracion.cicloEscolar}
                  onChange={(e) => updateConfiguracion({ cicloEscolar: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white disabled:opacity-60"
                />
              </div>
            </div>
          </div>
          <div className="rounded-2xl bg-[#0A1628] border border-slate-800 p-5 space-y-4">
            <h3 className="text-base font-extrabold text-white border-b border-slate-800 pb-3 flex items-center gap-2">
              <HardDrive className="w-5 h-5 text-sky-400" />
              Almacenamiento y Persistencia
            </h3>
            <div className="p-4 rounded-xl bg-[#060D1A] border border-slate-800">
              <div className="flex justify-between mb-1.5">
                <span className="font-bold text-white">Uso actual de Base de Datos</span>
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

      {/* TAB 2: ADMINISTRACIÓN DE USUARIOS (SOLO ADMINISTRADOR) */}
      {activeTab === 'usuarios' && isAdmin && (
        <div className="rounded-2xl bg-[#0A1628] border border-slate-800 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-extrabold text-white">
                Cuentas de Usuarios y Asignación de Roles
              </h3>
              <p className="text-xs text-slate-400">
                Solo el Administrador autorizado puede crear cuentas y asignar roles.
              </p>
            </div>
            <button
              onClick={() => {
                setUserModalError(null);
                setUserForm({
                  nombre: '',
                  nickname: '',
                  email: '',
                  password: '',
                  rol: 'Instructor',
                  cargo: CARGOS_CONTROLADOS[2],
                  cargoOption: CARGOS_CONTROLADOS[2],
                  cargoCustom: '',
                  institucion: 'Colegio Nacional San Andrés',
                  telefono: '',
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
          </div>

          <div className="space-y-3 text-xs">
            {db.usuarios.map((u) => (
              <div
                key={u.id}
                className="p-4 rounded-xl bg-[#060D1A] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center font-bold text-sky-300 shrink-0">
                    {u.avatar.slice(0, 2)}
                  </div>
                  <div>
                    <div className="font-bold text-white flex flex-wrap items-center gap-2">
                      {u.nombre}
                      {u.nickname && (
                        <span className="text-[11px] font-mono text-slate-400">
                          @{u.nickname}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-sky-500/15 text-sky-300 border border-sky-500/30">
                        {u.rol}
                      </span>
                    </div>
                    <div className="text-slate-400">
                      {u.email} • {u.cargo} ({u.institucion})
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const resolved = resolveCargoOption(u.cargo || '');
                      setUserModalError(null);
                      setUserForm({
                        ...u,
                        password: '',
                        cargoOption: resolved.option,
                        cargoCustom: resolved.custom,
                      });
                      setShowUserModal(true);
                    }}
                    className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400"
                    title="Editar usuario"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  {currentUser?.id !== u.id && (
                    <button
                      onClick={() => deleteUserByAdmin(u.id)}
                      className="p-2 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-rose-400"
                      title="Eliminar usuario"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal Usuario */}
      {showUserModal && isAdmin && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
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
              {userModalError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 font-medium">
                  {userModalError}
                </div>
              )}
              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Nombre y Apellido *
                </label>
                <input
                  type="text"
                  required
                  value={userForm.nombre}
                  onChange={(e) => setUserForm({ ...userForm, nombre: e.target.value })}
                  placeholder="Ej. Mateo Quispe"
                  className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Nickname (único) *
                  </label>
                  <input
                    type="text"
                    required
                    value={userForm.nickname || ''}
                    onChange={(e) => setUserForm({ ...userForm, nickname: e.target.value })}
                    placeholder="Ej. mateo.quispe"
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Correo Electrónico *
                  </label>
                  <input
                    type="email"
                    required
                    value={userForm.email}
                    onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Rol *</label>
                  <select
                    disabled={userForm.id === currentUser?.id}
                    value={userForm.rol}
                    onChange={(e) =>
                      setUserForm({ ...userForm, rol: e.target.value as RoleType })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white disabled:opacity-60"
                  >
                    <option value="Administrador">Administrador</option>
                    <option value="Instructor">Instructor</option>
                    <option value="Asistente">Asistente</option>
                  </select>
                  {userForm.id === currentUser?.id && (
                    <span className="text-[10px] text-slate-400 block mt-1">
                      No puedes modificar tu propio rol.
                    </span>
                  )}
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Cargo *</label>
                  <select
                    value={userForm.cargoOption || CARGOS_CONTROLADOS[2]}
                    onChange={(e) =>
                      setUserForm({ ...userForm, cargoOption: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  >
                    {CARGOS_CONTROLADOS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                    <option value="Otro">Otro cargo...</option>
                  </select>
                </div>
              </div>
              {userForm.cargoOption === 'Otro' && (
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Especificar Cargo *</label>
                  <input
                    type="text"
                    required
                    value={userForm.cargoCustom || ''}
                    onChange={(e) => setUserForm({ ...userForm, cargoCustom: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
              )}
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
