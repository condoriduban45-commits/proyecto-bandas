import React, { useState } from 'react';
import {
  LayoutDashboard,
  Flag,
  Users,
  Wrench,
  Music2,
  Compass,
  CalendarClock,
  Trophy,
  ListMusic,
  FileBarChart2,
  DatabaseBackup,
  Settings,
  LogOut,
  Menu,
  X,
  Music,
  PenTool,
  CheckCircle2,
  AlertTriangle,
  Info,
  Shield,
} from 'lucide-react';
import { AppProvider, useApp } from './store/AppContext';
import { ModuleKey, RoleType } from './types';
import { AuthScreen } from './components/AuthScreen';
import { DashboardModule } from './components/DashboardModule';
import { BandasModule } from './components/BandasModule';
import { EstudiantesModule } from './components/EstudiantesModule';
import { InstrumentosModule } from './components/InstrumentosModule';
import { BibliotecaMusicalModule } from './components/BibliotecaMusicalModule';
import { CreacionPartiturasModule } from './components/CreacionPartiturasModule';
import { CoreografiasModule } from './components/CoreografiasModule';
import { EnsayosModule } from './components/EnsayosModule';
import { EventosModule } from './components/EventosModule';
import { RepertorioModule } from './components/RepertorioModule';
import { ReportesModule } from './components/ReportesModule';
import { BackupsModule } from './components/BackupsModule';
import { ConfiguracionModule } from './components/ConfiguracionModule';
const MainShell: React.FC = () => {
  const {
    db,
    currentUser,
    authLoading,
    backendMode,
    activeModule,
    setActiveModule,
    selectedBandaId,
    setSelectedBandaId,
    serverSyncStatus,
    lastSavedAt,
    toasts,
    dismissToast,
    logout,
    quickLoginByRole,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#060D1A] text-slate-100 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-gradient-to-br from-sky-400 to-blue-700 flex items-center justify-center shadow-lg shadow-sky-500/25 animate-pulse">
            <Music className="w-6 h-6 text-white" />
          </div>
          <p className="text-xs font-semibold text-sky-300 tracking-wide">
            Conectando con MARCHCORE...
          </p>
        </div>
      </div>
    );
  }
  if (!currentUser) {
    return <AuthScreen />;
  }
  const navItems: Array<{
    key: ModuleKey;
    label: string;
    icon: React.ElementType;
    badge?: string | number;
    priority?: boolean;
  }> = [
    { key: 'dashboard', label: 'Panel Principal', icon: LayoutDashboard },
    {
      key: 'coreografias',
      label: 'Estudio de Coreografías',
      icon: Compass,
      badge: 'DRILL',
      priority: true,
    },
    {
      key: 'creacion_partituras',
      label: 'Creación de Partituras',
      icon: PenTool,
      badge: 'SCORE',
      priority: true,
    },
    { key: 'bandas', label: 'Gestión de Bandas', icon: Flag, badge: db.bandas.length },
    { key: 'estudiantes', label: 'Estudiantes', icon: Users, badge: db.estudiantes.length },
    { key: 'instrumentos', label: 'Control de Instrumentos', icon: Wrench, badge: db.instrumentos.length },
    { key: 'biblioteca', label: 'Biblioteca Musical', icon: Music2, badge: db.archivosMusicales.length },
    { key: 'repertorio', label: 'Planificación Musical', icon: ListMusic, badge: db.repertorios.length },
    { key: 'ensayos', label: 'Ensayos y Asistencia', icon: CalendarClock, badge: db.ensayos.length },
    { key: 'eventos', label: 'Presentaciones y Eventos', icon: Trophy, badge: db.eventos.length },
    { key: 'reportes', label: 'Reportes (PDF / Excel)', icon: FileBarChart2 },
    { key: 'backups', label: 'Backups y Base de Datos', icon: DatabaseBackup, badge: '17 SQL' },
    { key: 'configuracion', label: 'Configuración y Roles', icon: Settings },
  ];
  const handleSelectNav = (k: ModuleKey) => {
    setActiveModule(k);
    setMobileMenuOpen(false);
  };
  return (
    <div className="min-h-screen bg-[#060D1A] text-slate-100 flex">
      {/* Desktop & Mobile Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 bg-[#0A1628] border-r border-slate-800/90 flex flex-col justify-between transition-transform duration-300 lg:static lg:translate-x-0 no-print ${          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'        }`}
      >
        <div>
          {/* Brand Logo Header */}
          <div className="p-5 border-b border-slate-800/90 flex items-center justify-between">
            <div
              onClick={() => handleSelectNav('dashboard')}
              className="flex items-center gap-3 cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-blue-700 flex items-center justify-center shadow-lg shadow-sky-500/25">
                <Music className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-sky-400">
                  SISTEMA INTEGRAL
                </div>
                <div className="text-sm font-black tracking-tight text-white">
                  MARCHCORE
                </div>
              </div>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          {/* Navigation Links */}
          <nav className="p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-180px)]">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeModule === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => handleSelectNav(item.key)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${                    isActive                      ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-lg shadow-sky-500/20'                      : item.priority                      ? 'bg-sky-500/10 text-sky-300 border border-sky-500/30 hover:bg-sky-500/20'                      : 'text-slate-300 hover:bg-slate-900 hover:text-white'                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 ${
                        isActive ? 'text-white' : item.priority ? 'text-sky-400' : 'text-slate-400'
                      }`}
                    />
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && (
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                        isActive
                          ? 'bg-slate-950/40 text-white'
                          : item.priority
                          ? 'bg-sky-400 text-slate-950 font-black'
                          : 'bg-[#060D1A] text-slate-400 border border-slate-800'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
        {/* User Footer Card */}
        <div className="p-4 border-t border-slate-800/90 bg-[#071120]">
          <div className="flex items-center justify-between gap-2">
            <div
              onClick={() => handleSelectNav('configuracion')}
              className="flex items-center gap-2.5 min-w-0 cursor-pointer"
            >
              {currentUser.avatar.startsWith('data:image') ? (
                <img
                  src={currentUser.avatar}
                  alt={currentUser.nombre}
                  className="w-9 h-9 rounded-xl object-cover border border-sky-400 shrink-0"
                />
              ) : (
                <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center font-bold text-xs text-sky-300 shrink-0">
                  {currentUser.avatar.slice(0, 2)}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">{currentUser.nombre}</div>
                <div className="text-[11px] text-sky-400 font-semibold">{currentUser.rol}</div>
              </div>
            </div>
            <button
              onClick={logout}
              title="Cerrar sesión"
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 transition shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Sticky Header */}
        <header className="sticky top-0 z-30 bg-[#0A1628]/90 backdrop-blur-md border-b border-slate-800/90 px-4 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-slate-800 text-slate-200"
            >
              <Menu className="w-5 h-5" />
            </button>
            {/* Active Band Global Selector */}
            <div className="flex items-center gap-2 bg-[#060D1A] border border-slate-700/90 rounded-xl px-3 py-1.5 text-xs">
              <Flag className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="text-slate-400 hidden sm:inline">Banda:</span>
              <select
                value={selectedBandaId}
                onChange={(e) => setSelectedBandaId(e.target.value)}
                className="bg-transparent text-white font-bold focus:outline-none max-w-[220px] sm:max-w-xs truncate"
              >
                <option value="todas" className="bg-[#0A1628]">
                  Todas las Bandas ({db.bandas.length})
                </option>
                {db.bandas.map((b) => (
                  <option key={b.id} value={b.id} className="bg-[#0A1628]">
                    {b.logotipo} {b.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {/* Right Header Controls: DB Sync Status + Quick Role Switcher */}
          <div className="flex items-center gap-3 text-xs">
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#060D1A] border border-slate-800 text-slate-300">
              <span
                className={`w-2 h-2 rounded-full ${
                  serverSyncStatus === 'sincronizado'
                    ? 'bg-emerald-400'
                    : serverSyncStatus === 'guardando'
                    ? 'bg-amber-400 animate-ping'
                    : 'bg-sky-400'
                }`}
              />
              <span className="font-mono text-[11px]">
                {backendMode === 'neon' ? 'Neon PostgreSQL' : 'BD Local'} • {lastSavedAt}
              </span>
            </div>
            {backendMode === 'local' ? (
              <div className="flex items-center gap-1.5 bg-[#060D1A] border border-slate-800 rounded-xl px-2.5 py-1.5">
                <Shield className="w-3.5 h-3.5 text-sky-400" />
                <span className="text-slate-400 hidden sm:inline">Rol:</span>
                <select
                  value={currentUser.rol}
                  onChange={(e) => quickLoginByRole(e.target.value as RoleType)}
                  className="bg-transparent text-sky-300 font-bold focus:outline-none"
                  title="Cambiar rol activo para verificar permisos"
                >
                  <option value="Administrador" className="bg-[#0A1628]">Administrador</option>
                  <option value="Instructor" className="bg-[#0A1628]">Instructor</option>
                  <option value="Asistente" className="bg-[#0A1628]">Asistente</option>
                </select>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 bg-[#060D1A] border border-slate-800 rounded-xl px-3 py-1.5">
                <Shield className="w-3.5 h-3.5 text-sky-400" />
                <span className="text-sky-300 font-bold">{currentUser.rol}</span>
              </div>
            )}
          </div>
        </header>
        {/* Active Module Viewport */}
        <main className="flex-1 p-4 lg:p-7 max-w-[1600px] w-full mx-auto">
          {activeModule === 'dashboard' && <DashboardModule />}
          {activeModule === 'bandas' && <BandasModule />}
          {activeModule === 'estudiantes' && <EstudiantesModule />}
          {activeModule === 'instrumentos' && <InstrumentosModule />}
          {activeModule === 'biblioteca' && <BibliotecaMusicalModule />}
          {activeModule === 'creacion_partituras' && <CreacionPartiturasModule />}
          {activeModule === 'coreografias' && <CoreografiasModule />}
          {activeModule === 'ensayos' && <EnsayosModule />}
          {activeModule === 'eventos' && <EventosModule />}
          {activeModule === 'repertorio' && <RepertorioModule />}
          {activeModule === 'reportes' && <ReportesModule />}
          {activeModule === 'backups' && <BackupsModule />}
          {activeModule === 'configuracion' && <ConfiguracionModule />}
        </main>
      </div>
      {/* Toast Notifications */}
      <div className="fixed bottom-5 right-5 z-50 space-y-2 max-w-sm w-full pointer-events-none no-print">
        {toasts.map((t) => (
          <div
            key={t.id}
            onClick={() => dismissToast(t.id)}
            className="pointer-events-auto cursor-pointer p-3.5 rounded-xl bg-[#0A1628]/95 backdrop-blur-md border border-sky-500/40 shadow-2xl flex items-start gap-2.5 text-xs animate-fade-in"
          >
            {t.type === 'exito' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : t.type === 'alerta' ? (
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            )}
            <span className="text-slate-100 font-medium leading-snug">{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
export function App() {
  return (
    <AppProvider>
      <MainShell />
    </AppProvider>
  );
}
export default App;
