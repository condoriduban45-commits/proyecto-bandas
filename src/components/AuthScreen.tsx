import React, { useEffect, useState } from 'react';
import {
  Music,
  ShieldCheck,
  Lock,
  Mail,
  UserPlus,
  KeyRound,
  CheckCircle2,
  Building2,
  UserCheck,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import {
  CARGOS_CONTROLADOS,
  validateCargo,
  validateDescriptiveText,
  validateEmail,
  validateFullName,
  validateNickname,
} from '../utils/validationRules';
export const AuthScreen: React.FC = () => {
  const {
    login,
    registerAccount,
    requestPasswordRecovery,
    resetPasswordWithCode,
  } = useApp();
  const [mode, setMode] = useState<'login' | 'register' | 'recover' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setEmail('');
    setPassword('');
    setRemember(false);
    setShowPwd(false);
  }, []);
  // Register fields
  const [nombre, setNombre] = useState('');
  const [nickname, setNickname] = useState('');
  const [institucion, setInstitucion] = useState('');
  const [cargoOption, setCargoOption] = useState<string>(CARGOS_CONTROLADOS[7]);
  const [cargoCustom, setCargoCustom] = useState('');
  // Recovery fields
  const [recoveryCode, setRecoveryCode] = useState('');
  const [generatedCodePreview, setGeneratedCodePreview] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const res = await login(email, password, remember);
      if (!res.ok) {
        setErrorMsg(res.error || 'Error al iniciar sesión');
      } else {
        setEmail('');
        setPassword('');
        setRemember(false);
        setShowPwd(false);
      }
    } finally {
      setIsSubmitting(false);
    }
  };
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const nameCheck = validateFullName(nombre);
    if (!nameCheck.valid) {
      setErrorMsg(nameCheck.error || 'Nombre y apellido inválidos.');
      return;
    }
    const nickCheck = validateNickname(nickname);
    if (!nickCheck.valid) {
      setErrorMsg(nickCheck.error || 'Nickname inválido.');
      return;
    }
    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      setErrorMsg(emailCheck.error || 'Correo inválido.');
      return;
    }
    const selectedCargo = cargoOption === 'Otro' ? cargoCustom : cargoOption;
    const cargoCheck = validateCargo(selectedCargo);
    if (!cargoCheck.valid) {
      setErrorMsg(cargoCheck.error || 'Cargo inválido.');
      return;
    }
    const instText = institucion.trim() || 'Colegio Nacional San Andrés';
    const instCheck = validateDescriptiveText(instText, 'Institución educativa', 3, 160);
    if (!instCheck.valid) {
      setErrorMsg(instCheck.error || 'Institución inválida.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await registerAccount({
        nombre: nameCheck.normalized,
        nickname: nickCheck.normalized,
        email: emailCheck.normalized,
        password,
        institucion: instCheck.normalized,
        cargo: cargoCheck.normalized,
      });
      if (!res.ok) {
        setErrorMsg(res.error || 'No se pudo crear la cuenta.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };
  const handleRecoverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const res = await requestPasswordRecovery(email);
      if (!res.ok) {
        setErrorMsg(res.error || 'Correo no encontrado.');
        return;
      }
      setGeneratedCodePreview(res.code || null);
      if (res.code) setRecoveryCode(res.code);
      setSuccessMsg(
        res.code
          ? `Código de seguridad generado para ${email}. Código de demostración: ${res.code}`
          : `Código de seguridad generado para ${email}.`
      );
      setMode('reset');
    } finally {
      setIsSubmitting(false);
    }
  };
  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (newPassword.length < 6) {
      setErrorMsg('La nueva contraseña debe tener mínimo 6 caracteres.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await resetPasswordWithCode(email, recoveryCode, newPassword);
      if (!res.ok) {
        setErrorMsg(res.error || 'Código incorrecto.');
        return;
      }
      setPassword('');
      setNewPassword('');
      setRecoveryCode('');
      setShowPwd(false);
      setSuccessMsg('Contraseña actualizada correctamente. Inicia sesión con tu nueva clave.');
      setMode('login');
    } finally {
      setIsSubmitting(false);
    }
  };
  return (
    <div className="min-h-screen bg-[#060D1A] text-slate-100 flex flex-col lg:flex-row relative overflow-hidden">
      {/* Decorative Musical & Field Background Grid */}
      <div
        className="absolute inset-0 opacity-15 pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 25%, #0EA5E9 0%, transparent 35%), radial-gradient(circle at 80% 80%, #1E4072 0%, transparent 40%)',
        }}
      />
      {/* Left Showcase Column */}
      <div className="lg:w-7/12 p-6 lg:p-10 flex flex-col justify-center gap-6 relative z-10 border-b lg:border-b-0 lg:border-r border-slate-800/80 bg-[#0A1628]/70 backdrop-blur-md">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-400 to-blue-700 flex items-center justify-center shadow-lg shadow-sky-500/25">
              <Music className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-[10px] font-bold tracking-[0.22em] text-sky-400 uppercase block">
                Sistema para Bandas Estudiantiles
              </span>
              <h1 className="text-2xl font-extrabold tracking-tight text-white">
                MARCHCORE
              </h1>
            </div>
          </div>
          <div className="mt-6 max-w-xl">
            <h2 className="text-2xl lg:text-3xl font-black text-white leading-tight">
              Gestión integral para bandas de marcha y música.
            </h2>
            <p className="mt-2 text-slate-300 text-sm leading-relaxed">
              Coreografías, partituras, integrantes, instrumentos y ensayos en un solo sistema.
            </p>
          </div>
          {/* Interactive Field Mini Preview Card */}
          <div className="mt-6 rounded-2xl bg-[#071120] border border-sky-500/30 p-4 shadow-2xl max-w-xl">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
              <span className="font-semibold text-sky-400 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                SIMULADOR DE CAMPO 8-A-5 INTEGRADO
              </span>
              <span className="font-mono">Yarda 50 • 128 BPM • 4/4</span>
            </div>
            <div className="h-36 rounded-xl bg-[#0B281E] border border-sky-400/30 relative overflow-hidden flex items-center justify-center">
              {/* Yard lines */}
              {[15, 30, 50, 70, 85].map((x) => (
                <div
                  key={x}
                  className="absolute top-0 bottom-0 border-l border-white/15"
                  style={{ left: `${x}%` }}
                />
              ))}
              <div className="absolute left-0 right-0 top-1/3 border-t border-dashed border-sky-400/30" />
              <div className="absolute left-0 right-0 bottom-1/3 border-t border-dashed border-sky-400/30" />
              {/* Sample diamond formation dots */}
              {[
                { x: 50, y: 20, c: '#38BDF8', l: 'T1' },
                { x: 38, y: 38, c: '#38BDF8', l: 'T2' },
                { x: 62, y: 38, c: '#38BDF8', l: 'M1' },
                { x: 26, y: 52, c: '#34D399', l: 'S1' },
                { x: 50, y: 52, c: '#F59E0B', l: 'P1' },
                { x: 74, y: 52, c: '#34D399', l: 'S2' },
                { x: 38, y: 68, c: '#F43F5E', l: 'G1' },
                { x: 62, y: 68, c: '#F43F5E', l: 'G2' },
                { x: 50, y: 82, c: '#FACC15', l: 'D1' },
              ].map((dot, idx) => (
                <div
                  key={idx}
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-slate-950 shadow-md border border-white absolute"
                  style={{
                    left: `calc(${dot.x}% - 12px)`,
                    top: `calc(${dot.y}% - 12px)`,
                    backgroundColor: dot.c,
                  }}
                >
                  {dot.l}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {/* Right Authentication Form Column */}
      <div className="lg:w-5/12 p-8 lg:p-14 flex items-center justify-center relative z-10">
        <div className="w-full max-w-md bg-[#0A1628] border border-slate-800 rounded-2xl p-7 shadow-2xl">
          {/* Mode Tabs */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#060D1A] border border-slate-800 mb-6 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setPassword('');
                setShowPwd(false);
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`py-2 rounded-lg transition ${
                mode === 'login'
                  ? 'bg-sky-500 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Iniciar Sesión
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setPassword('');
                setShowPwd(false);
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`py-2 rounded-lg transition ${
                mode === 'register'
                  ? 'bg-sky-500 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Crear Cuenta
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('recover');
                setPassword('');
                setShowPwd(false);
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`py-2 rounded-lg transition ${
                mode === 'recover' || mode === 'reset'
                  ? 'bg-sky-500 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Recuperar Clave
            </button>
          </div>
          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-medium">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs font-medium flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} autoComplete="off" className="space-y-4">
              <div>
                <h3 className="text-xl font-bold text-white">Acceso de Instructores</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Ingresa tus credenciales para acceder al panel de gestión.
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Correo Electrónico Institucional
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    autoComplete="off"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="correo@institucion.edu"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-sm text-white focus:border-sky-400 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type={showPwd ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-sm text-white focus:border-sky-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd(!showPwd)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-white"
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-900 text-sky-500"
                  />
                  Mantener la sesión iniciada
                </label>
                <button
                  type="button"
                  onClick={() => setMode('recover')}
                  className="text-sky-400 hover:underline font-medium"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 disabled:opacity-60 text-white font-bold text-sm shadow-lg shadow-sky-500/25 flex items-center justify-center gap-2 transition"
              >
                <ShieldCheck className="w-4 h-4" />
                {isSubmitting ? 'Verificando...' : 'Iniciar Sesión en MARCHCORE'}
              </button>
            </form>
          )}
          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} autoComplete="off" className="space-y-3">
              <div>
                <h3 className="text-xl font-bold text-white">Crear Nueva Cuenta</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Registra tu cuenta personal. El rol se inicia como Asistente y solo un Administrador puede ampliarlo.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Nombre y Apellido *
                  </label>
                  <input
                    type="text"
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Ej. Carlos Mendoza"
                    className="w-full px-3.5 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-sm text-white focus:border-sky-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Nickname (único) *
                  </label>
                  <input
                    type="text"
                    required
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="Ej. carlos.mendoza"
                    className="w-full px-3.5 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-sm text-white focus:border-sky-400 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Correo Electrónico *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="carlos@colegio.edu"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-sm text-white focus:border-sky-400 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Rol Inicial
                  </label>
                  <div className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-xs text-sky-300 font-semibold">
                    Asistente (gestionado por Admin)
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Cargo *
                  </label>
                  <select
                    value={cargoOption}
                    onChange={(e) => setCargoOption(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-sm text-white focus:border-sky-400 focus:outline-none"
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
              {cargoOption === 'Otro' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Especificar Cargo *
                  </label>
                  <input
                    type="text"
                    required
                    value={cargoCustom}
                    onChange={(e) => setCargoCustom(e.target.value)}
                    placeholder="Ej. Coordinador de Metales"
                    className="w-full px-3.5 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-sm text-white focus:border-sky-400 focus:outline-none"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Institución Educativa *
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={institucion}
                    onChange={(e) => setInstitucion(e.target.value)}
                    placeholder="Colegio / Unidad Educativa"
                    className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-sm text-white focus:border-sky-400 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Contraseña (mínimo 6 caracteres) *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-sm text-white focus:border-sky-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition"
              >
                <UserPlus className="w-4 h-4" />
                {isSubmitting ? 'Registrando...' : 'Registrar Cuenta y Entrar'}
              </button>
            </form>
          )}
          {mode === 'recover' && (
            <form onSubmit={handleRecoverSubmit} className="space-y-4">
              <div>
                <h3 className="text-xl font-bold text-white">Recuperar Contraseña</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Ingresa tu correo registrado para generar un código de restablecimiento.
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Correo Electrónico Registrado
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-sm text-white focus:border-sky-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition"
              >
                <KeyRound className="w-4 h-4" />
                Generar Código de Recuperación
              </button>
            </form>
          )}
          {mode === 'reset' && (
            <form onSubmit={handleResetSubmit} className="space-y-4">
              <div>
                <h3 className="text-xl font-bold text-white">Restablecer Contraseña</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Introduce el código de 6 dígitos y define tu nueva contraseña.
                </p>
              </div>
              {generatedCodePreview && (
                <div className="p-2.5 rounded-lg bg-sky-500/10 border border-sky-400/30 text-xs text-sky-300 font-mono">
                  Código activo verificado: <strong>{generatedCodePreview}</strong>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Código de Verificación (6 dígitos)
                </label>
                <input
                  type="text"
                  required
                  value={recoveryCode}
                  onChange={(e) => setRecoveryCode(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-sm text-white font-mono focus:border-sky-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Nueva Contraseña
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nueva clave segura"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-sm text-white focus:border-sky-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition"
              >
                <UserCheck className="w-4 h-4" />
                Confirmar Nueva Contraseña
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
