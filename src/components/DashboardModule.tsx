import React from 'react';
import {
  Flag,
  Users,
  Wrench,
  CalendarClock,
  Trophy,
  Activity,
  Compass,
  Music2,
  ClipboardCheck,
  FileBarChart2,
  DatabaseBackup,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Play,
  MapPin,
  Music,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { SECTION_COLORS } from '../utils/formationGenerators';
import { SeccionBanda } from '../types';

export const DashboardModule: React.FC = () => {
  const { db, currentUser, selectedBandaId, setActiveModule } = useApp();
  const isAdmin = currentUser?.rol === 'Administrador';

  const filteredEstudiantes =
    selectedBandaId === 'todas'
      ? db.estudiantes
      : db.estudiantes.filter((e) => e.bandaId === selectedBandaId);
  const filteredInstrumentos =
    selectedBandaId === 'todas'
      ? db.instrumentos
      : db.instrumentos.filter((i) => i.bandaId === selectedBandaId);
  const filteredEnsayos =
    selectedBandaId === 'todas'
      ? db.ensayos
      : db.ensayos.filter((e) => e.bandaId === selectedBandaId);
  const filteredEventos =
    selectedBandaId === 'todas'
      ? db.eventos
      : db.eventos.filter((e) => e.bandaId === selectedBandaId);

  // Attendance calculation
  const allAttendanceRecords = filteredEnsayos.flatMap((e) => e.asistencias);
  const totalPresent = allAttendanceRecords.filter((a) => a.estado === 'Presente').length;
  const totalLate = allAttendanceRecords.filter((a) => a.estado === 'Retraso').length;
  const totalJustified = allAttendanceRecords.filter((a) => a.estado === 'Justificado').length;
  const totalAbsent = allAttendanceRecords.filter((a) => a.estado === 'Ausente').length;
  const attendanceRate =
    allAttendanceRecords.length > 0
      ? Math.round(((totalPresent + totalLate) / allAttendanceRecords.length) * 100)
      : 94;

  // Section distribution
  const sections: SeccionBanda[] = [
    'Viento Metal',
    'Viento Madera',
    'Batería / Percusión',
    'Ensamble Pit',
    'Guardia de Honor',
    'Bastoneras / Dirección',
  ];

  // Instrument states
  const instDisponibles = filteredInstrumentos.filter((i) => i.estado === 'Disponible').length;
  const instPrestados = filteredInstrumentos.filter((i) => i.estado === 'Prestado').length;
  const instMantenimiento = filteredInstrumentos.filter((i) => i.estado === 'En Mantenimiento').length;
  const instDanados = filteredInstrumentos.filter((i) => i.estado === 'Dañado').length;

  const quickActions = [
    {
      label: 'Diseñar Coreografía',
      sub: `${db.coreografias.length} proyectos`,
      icon: Compass,
      mod: 'coreografias' as const,
      accent: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
    },
    {
      label: 'Registrar Estudiante',
      sub: 'Plantilla y secciones',
      icon: Users,
      mod: 'estudiantes' as const,
      accent: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    },
    {
      label: 'Asignar Instrumento',
      sub: 'Control de inventario',
      icon: Wrench,
      mod: 'instrumentos' as const,
      accent: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    },
    {
      label: 'Biblioteca Musical',
      sub: `${db.archivosMusicales.length} audios y PDFs`,
      icon: Music2,
      mod: 'biblioteca' as const,
      accent: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-300',
    },
    {
      label: 'Exportar Reportes',
      sub: 'PDF y Excel',
      icon: FileBarChart2,
      mod: 'reportes' as const,
      accent: 'border-purple-500/30 bg-purple-500/10 text-purple-300',
    },
    ...(isAdmin
      ? [
          {
            label: 'Base de Datos',
            sub: `${db.respaldos.length} respaldos`,
            icon: DatabaseBackup,
            mod: 'backups' as const,
            accent: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-4">
      {/* Compact Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0A1628] via-[#12294D] to-[#0D213F] border border-sky-500/30 px-5 py-4 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl lg:text-2xl font-extrabold text-white">
              Panel Principal
            </h2>
            <p className="text-slate-300 text-xs mt-0.5">
              Resumen de bandas, inventario, asistencia y acceso directo al estudio de coreografías.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              onClick={() => setActiveModule('coreografias')}
              className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-sky-500/20 transition"
            >
              <Play className="w-3.5 h-3.5 fill-slate-950" />
              Estudio de Coreografías
            </button>
            <button
              onClick={() => setActiveModule('ensayos')}
              className="px-3.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-white font-semibold text-xs border border-slate-600/80 flex items-center gap-2 transition"
            >
              <ClipboardCheck className="w-3.5 h-3.5 text-sky-400" />
              Tomar Asistencia
            </button>
          </div>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div
          onClick={() => setActiveModule('bandas')}
          className="cursor-pointer rounded-2xl bg-[#0A1628] border border-slate-800 hover:border-sky-500/50 p-4 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Bandas
            </span>
            <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
              <Flag className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-black text-white">{db.bandas.length}</span>
            <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
              {db.bandas.filter((b) => b.estado === 'Activa').length} Activas
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1.5 truncate">
            {db.bandas[0]?.nombre || 'Sin bandas'}
          </p>
        </div>

        <div
          onClick={() => setActiveModule('estudiantes')}
          className="cursor-pointer rounded-2xl bg-[#0A1628] border border-slate-800 hover:border-sky-500/50 p-4 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Estudiantes
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-black text-white">{filteredEstudiantes.length}</span>
            <span className="text-xs font-semibold text-sky-400">
              {filteredEstudiantes.filter((e) => e.estado === 'Activo').length} Activos
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            6 secciones instrumentales
          </p>
        </div>

        <div
          onClick={() => setActiveModule('instrumentos')}
          className="cursor-pointer rounded-2xl bg-[#0A1628] border border-slate-800 hover:border-sky-500/50 p-4 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Instrumentos
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Wrench className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-black text-white">{filteredInstrumentos.length}</span>
            <span className="text-xs font-semibold text-amber-300">
              {instPrestados} asignados • {instDisponibles} libres
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            {instMantenimiento} mantenimiento • {instDanados} taller
          </p>
        </div>

        <div
          onClick={() => setActiveModule('ensayos')}
          className="cursor-pointer rounded-2xl bg-[#0A1628] border border-slate-800 hover:border-sky-500/50 p-4 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Asistencia
            </span>
            <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <ClipboardCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-black text-white">{attendanceRate}%</span>
            <span className="text-xs font-semibold text-emerald-400">
              {filteredEnsayos.length} ensayos
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            {totalPresent} presentes • {totalLate} retrasos • {totalJustified} justif.
          </p>
        </div>
      </div>

      {/* Quick Access Bar */}
      <div className="rounded-2xl bg-[#0A1628] border border-slate-800 p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400 mb-2.5">
          Accesos Rápidos
        </h3>
        <div
          className={`grid grid-cols-2 sm:grid-cols-3 ${
            isAdmin ? 'lg:grid-cols-6' : 'lg:grid-cols-5'
          } gap-2.5`}
        >
          {quickActions.map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.label}
                onClick={() => setActiveModule(btn.mod)}
                className="p-3 rounded-xl bg-[#060D1A] hover:bg-slate-900 border border-slate-800 hover:border-sky-400/50 text-left transition flex items-center gap-3 group"
              >
                <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${btn.accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white group-hover:text-sky-300 transition truncate">
                    {btn.label}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">{btn.sub}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Middle Row: Attendance Statistics + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Attendance Statistics & Breakdown */}
        <div className="lg:col-span-7 rounded-2xl bg-[#0A1628] border border-slate-800 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white">
              Asistencia y Distribución por Sección
            </h3>
            <button
              onClick={() => setActiveModule('reportes')}
              className="text-xs font-semibold text-sky-400 hover:underline"
            >
              Ver reporte →
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
              <div className="text-[11px] text-emerald-300 font-semibold">Presentes</div>
              <div className="text-lg font-black text-white">{totalPresent}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30">
              <div className="text-[11px] text-amber-300 font-semibold">Retrasos</div>
              <div className="text-lg font-black text-white">{totalLate}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-sky-500/10 border border-sky-500/30">
              <div className="text-[11px] text-sky-300 font-semibold">Justificados</div>
              <div className="text-lg font-black text-white">{totalJustified}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30">
              <div className="text-[11px] text-rose-300 font-semibold">Ausentes</div>
              <div className="text-lg font-black text-white">{totalAbsent}</div>
            </div>
          </div>
          <div className="space-y-2.5">
            {sections.map((sec) => {
              const count = filteredEstudiantes.filter((e) => e.seccion === sec).length;
              const pct =
                filteredEstudiantes.length > 0
                  ? Math.round((count / filteredEstudiantes.length) * 100)
                  : 0;
              return (
                <div key={sec}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-200 flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: SECTION_COLORS[sec] }}
                      />
                      {sec}
                    </span>
                    <span className="text-slate-400 font-mono">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#060D1A] overflow-hidden border border-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(6, pct)}%`,
                        backgroundColor: SECTION_COLORS[sec],
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Activities Feed */}
        <div className="lg:col-span-5 rounded-2xl bg-[#0A1628] border border-slate-800 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-sky-400" />
              Últimas Actividades
            </h3>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-300 border border-sky-500/30">
              En vivo
            </span>
          </div>
          <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
            {db.actividades.slice(0, 6).map((act) => (
              <div
                key={act.id}
                className="p-2.5 rounded-xl bg-[#060D1A] border border-slate-800/90 flex items-start gap-2.5"
              >
                <div className="mt-0.5 shrink-0">
                  {act.tipo === 'exito' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : act.tipo === 'alerta' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                  ) : (
                    <Clock className="w-4 h-4 text-sky-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-sky-400">{act.modulo}</span>
                    <span className="text-[10px] text-slate-500 font-mono">{act.fecha}</span>
                  </div>
                  <p className="text-xs text-slate-200 mt-0.5 leading-snug">{act.accion}</p>
                  <span className="text-[11px] text-slate-400">Por: {act.usuario}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Próximos Ensayos + Próximas Presentaciones */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <div className="rounded-2xl bg-[#0A1628] border border-slate-800 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-sky-400" />
              Próximos Ensayos
            </h3>
            <button
              onClick={() => setActiveModule('ensayos')}
              className="text-xs font-semibold text-sky-400 hover:underline"
            >
              Gestionar →
            </button>
          </div>
          <div className="space-y-2.5">
            {filteredEnsayos.slice(0, 3).map((ens) => {
              const banda = db.bandas.find((b) => b.id === ens.bandaId);
              return (
                <div
                  key={ens.id}
                  className="p-3 rounded-xl bg-[#060D1A] border border-slate-800 hover:border-sky-500/40 transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">
                      {ens.fecha} • {ens.horaInicio} - {ens.horaFin}
                    </span>
                    <span className="text-xs font-semibold text-emerald-400">{ens.seccion}</span>
                  </div>
                  <h4 className="text-xs font-bold text-white mt-1.5">{ens.objetivo}</h4>
                  <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-sky-400 shrink-0" />
                      {ens.lugar}
                    </span>
                    <span className="text-slate-500 truncate">{banda?.nombre}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl bg-[#0A1628] border border-slate-800 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              Próximos Eventos
            </h3>
            <button
              onClick={() => setActiveModule('eventos')}
              className="text-xs font-semibold text-sky-400 hover:underline"
            >
              Calendario →
            </button>
          </div>
          <div className="space-y-2.5">
            {filteredEventos.slice(0, 3).map((evt) => (
              <div
                key={evt.id}
                className="p-3 rounded-xl bg-[#060D1A] border border-slate-800 hover:border-amber-500/40 transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    {evt.fecha} • {evt.hora} hrs
                  </span>
                  <span className="text-xs font-semibold text-sky-400">{evt.estado}</span>
                </div>
                <h4 className="text-xs font-bold text-white mt-1.5">{evt.nombre}</h4>
                <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-amber-400 shrink-0" />
                  {evt.ubicacion} — {evt.ordenPresentacion}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {evt.programaMusical.slice(0, 2).map((obra, i) => (
                    <span
                      key={i}
                      className="text-[11px] px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300 inline-flex items-center gap-1"
                    >
                      <Music className="w-3 h-3 text-sky-400" />
                      {obra}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
