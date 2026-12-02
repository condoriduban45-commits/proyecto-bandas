import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  Plus,
  ClipboardCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  FileSpreadsheet,
  FileText,
  Trash2,
  Edit3,
  MapPin,
  Save,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { Ensayo, EstadoAsistencia, RegistroAsistencia } from '../types';
import { exportPrintablePDFReport, exportToExcelCSV } from '../utils/exportHelpers';
export const EnsayosModule: React.FC = () => {
  const {
    db,
    selectedBandaId,
    currentPermissions,
    saveEnsayo,
    deleteEnsayo,
    saveAsistenciaEnsayo,
    notify,
  } = useApp();
  const [selectedEnsayoId, setSelectedEnsayoId] = useState<string>(
    db.ensayos[0]?.id || 'ens-01'
  );
  const [showModal, setShowModal] = useState(false);
  const [activitiesInput, setActivitiesInput] = useState('');
  const filteredEnsayos = useMemo(() => {
    return db.ensayos.filter(
      (e) => selectedBandaId === 'todas' || e.bandaId === selectedBandaId
    );
  }, [db.ensayos, selectedBandaId]);
  const activeEnsayo: Ensayo | undefined = useMemo(() => {
    return (
      filteredEnsayos.find((e) => e.id === selectedEnsayoId) ||
      filteredEnsayos[0]
    );
  }, [filteredEnsayos, selectedEnsayoId]);
  const bandStudents = useMemo(() => {
    if (!activeEnsayo) return [];
    return db.estudiantes.filter((s) => {
      if (s.bandaId !== activeEnsayo.bandaId) return false;
      if (
        activeEnsayo.seccion !== 'Banda Completa' &&
        s.seccion !== activeEnsayo.seccion
      ) {
        return false;
      }
      return true;
    });
  }, [db.estudiantes, activeEnsayo]);
  // Local editable attendance list for active rehearsal
  const [localAttendance, setLocalAttendance] = useState<
    Record<string, { estado: EstadoAsistencia; nota: string }>
  >({});
  const getStudentAttendance = (estId: string): { estado: EstadoAsistencia; nota: string } => {
    if (localAttendance[estId]) return localAttendance[estId];
    const saved = activeEnsayo?.asistencias.find((a) => a.estudianteId === estId);
    return {
      estado: saved?.estado || 'Presente',
      nota: saved?.nota || '',
    };
  };
  const handleSetAttendance = (estId: string, estado: EstadoAsistencia) => {
    const current = getStudentAttendance(estId);
    setLocalAttendance((prev) => ({
      ...prev,
      [estId]: { ...current, estado },
    }));
  };
  const handleSetNote = (estId: string, nota: string) => {
    const current = getStudentAttendance(estId);
    setLocalAttendance((prev) => ({
      ...prev,
      [estId]: { ...current, nota },
    }));
  };
  const handleSaveAttendanceSheet = () => {
    if (!activeEnsayo) return;
    const records: RegistroAsistencia[] = bandStudents.map((s) => {
      const att = getStudentAttendance(s.id);
      return {
        estudianteId: s.id,
        estado: att.estado,
        nota: att.nota,
      };
    });
    saveAsistenciaEnsayo(activeEnsayo.id, records);
    setLocalAttendance({});
  };
  const handleMarkAllPresent = () => {
    const next: Record<string, { estado: EstadoAsistencia; nota: string }> = {};
    bandStudents.forEach((s) => {
      next[s.id] = { estado: 'Presente', nota: '' };
    });
    setLocalAttendance(next);
    notify('Todos los integrantes marcados como Presente. Haz clic en Guardar Planilla.', 'info');
  };
  const [form, setForm] = useState<Omit<Ensayo, 'id'> & { id?: string }>({
    bandaId: db.bandas[0]?.id || 'banda-1',
    fecha: '2026-12-03',
    horaInicio: '15:00',
    horaFin: '17:30',
    lugar: 'Cancha Principal del Colegio',
    seccion: 'Banda Completa',
    objetivo: '',
    actividades: [],
    observaciones: '',
    asistencias: [],
  });
  const openCreateModal = () => {
    setForm({
      bandaId: selectedBandaId === 'todas' ? db.bandas[0]?.id || 'banda-1' : selectedBandaId,
      fecha: new Date().toISOString().slice(0, 10),
      horaInicio: '15:00',
      horaFin: '17:30',
      lugar: 'Estadio / Patio de Honor',
      seccion: 'Banda Completa',
      objetivo: '',
      actividades: [],
      observaciones: '',
      asistencias: [],
    });
    setActivitiesInput('15:00 - Calentamiento físico y respiratorio\n15:30 - Montaje de Escenas 1 y 2\n16:30 - Ensayo de repertorio completo');
    setShowModal(true);
  };
  const openEditModal = (ens: Ensayo) => {
    setForm({ ...ens });
    setActivitiesInput(
      ens.actividades.map((a) => `${a.hora} - ${a.titulo}`).join('\n')
    );
    setShowModal(true);
  };
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.objetivo.trim()) return;
    const parsedActs = activitiesInput
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line, i) => {
        const parts = line.split('-');
        return {
          id: `act-${Date.now()}-${i}`,
          hora: parts[0]?.trim() || form.horaInicio,
          titulo: parts.slice(1).join('-').trim() || line,
          duracionMin: 30,
          completada: false,
        };
      });
    saveEnsayo({
      ...form,
      actividades: parsedActs,
    });
    setShowModal(false);
  };
  const exportAttendancePDF = () => {
    if (!activeEnsayo) return;
    const rows = bandStudents.map((s) => {
      const att = getStudentAttendance(s.id);
      return [
        s.numeroIntegrante,
        s.nombreCompleto,
        s.instrumento,
        s.seccion,
        att.estado,
        att.nota || '—',
      ];
    });
    exportPrintablePDFReport({
      title: `Reporte Oficial de Asistencia — ${activeEnsayo.fecha}`,
      subtitle: `Objetivo: ${activeEnsayo.objetivo} | Lugar: ${activeEnsayo.lugar} (${activeEnsayo.horaInicio}-${activeEnsayo.horaFin})`,
      bandName: db.bandas.find((b) => b.id === activeEnsayo.bandaId)?.nombre,
      headers: ['Código', 'Estudiante', 'Instrumento', 'Sección', 'Estado Asistencia', 'Observación'],
      rows,
      summaryItems: [
        { label: 'Convocados', value: bandStudents.length },
        { label: 'Presentes', value: rows.filter((r) => r[4] === 'Presente').length },
        { label: 'Retrasos', value: rows.filter((r) => r[4] === 'Retraso').length },
        { label: 'Ausentes / Justif.', value: rows.filter((r) => r[4] === 'Ausente' || r[4] === 'Justificado').length },
      ],
    });
  };
  const exportAttendanceExcel = () => {
    if (!activeEnsayo) return;
    exportToExcelCSV(
      `asistencia_ensayo_${activeEnsayo.fecha}.csv`,
      ['Fecha', 'Ensayo', 'Código', 'Estudiante', 'Instrumento', 'Sección', 'Estado', 'Observaciones'],
      bandStudents.map((s) => {
        const att = getStudentAttendance(s.id);
        return [
          activeEnsayo.fecha,
          activeEnsayo.objetivo,
          s.numeroIntegrante,
          s.nombreCompleto,
          s.instrumento,
          s.seccion,
          att.estado,
          att.nota,
        ];
      })
    );
    notify('Planilla de asistencia exportada a Excel (.csv)', 'exito');
  };
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#0A1628] border border-slate-800 rounded-2xl p-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-sky-400">
            Módulo 9 • Calendario y Control de Asistencia
          </span>
          <h2 className="text-2xl font-extrabold text-white mt-1 flex items-center gap-2.5">
            <CalendarClock className="w-6 h-6 text-sky-400" />
            Planificación de Ensayos y Asistencia
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Programa ensayos generales o seccionales, gestiona cronogramas de actividades y registra asistencia por estudiante.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={exportAttendancePDF}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-bold flex items-center gap-1.5"
          >
            <FileText className="w-4 h-4 text-rose-400" />
            Reporte Asistencia PDF
          </button>
          <button
            onClick={exportAttendanceExcel}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-bold flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            Exportar Excel
          </button>
          {currentPermissions.planificarEnsayos && (
            <button
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-sky-500/20"
            >
              <Plus className="w-4 h-4" />
              Programar Nuevo Ensayo
            </button>
          )}
        </div>
      </div>
      {/* Main Layout: Rehearsals List (Left 5 cols) + Attendance Sheet (Right 7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Scheduled Rehearsals Calendar Cards */}
        <div className="lg:col-span-5 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400">
            Calendario de Ensayos ({filteredEnsayos.length})
          </h3>
          {filteredEnsayos.map((ens) => {
            const isSelected = activeEnsayo?.id === ens.id;
            const banda = db.bandas.find((b) => b.id === ens.bandaId);
            const presCount = ens.asistencias.filter((a) => a.estado === 'Presente').length;
            return (
              <div
                key={ens.id}
                onClick={() => {
                  setSelectedEnsayoId(ens.id);
                  setLocalAttendance({});
                }}
                className={`cursor-pointer rounded-2xl p-5 border transition ${
                  isSelected
                    ? 'bg-[#0F2442] border-sky-400 shadow-lg shadow-sky-500/10'
                    : 'bg-[#0A1628] border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">
                    📅 {ens.fecha} • {ens.horaInicio} - {ens.horaFin}
                  </span>
                  <span className="text-xs font-bold text-emerald-400">{ens.seccion}</span>
                </div>
                <h4 className="text-sm font-extrabold text-white mt-2.5 leading-snug">
                  {ens.objetivo}
                </h4>
                <div className="mt-2 text-xs text-slate-400 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-sky-400" />
                    <span>{ens.lugar}</span>
                  </div>
                  <div className="text-[11px] text-slate-500">{banda?.nombre}</div>
                </div>
                {ens.actividades.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-slate-800/80 space-y-1">
                    {ens.actividades.slice(0, 3).map((act) => (
                      <div key={act.id} className="text-[11px] text-slate-300 flex items-center gap-2">
                        <span className="font-mono text-sky-400">{act.hora}</span>
                        <span className="truncate">{act.titulo}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div
                  className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between text-xs"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="text-emerald-400 font-semibold">
                    ✓ {presCount}/{ens.asistencias.length || bandStudents.length} Presentes
                  </span>
                  {currentPermissions.planificarEnsayos && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditModal(ens)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteEnsayo(ens.id)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        {/* Right: Interactive Attendance Tracker */}
        <div className="lg:col-span-7">
          {activeEnsayo ? (
            <div className="rounded-2xl bg-[#0A1628] border border-slate-800 p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4 mb-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                    Planilla de Control de Asistencia • {activeEnsayo.fecha}
                  </span>
                  <h3 className="text-lg font-extrabold text-white mt-0.5">
                    {activeEnsayo.objetivo}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Sección convocada: <strong>{activeEnsayo.seccion}</strong> ({bandStudents.length} estudiantes)
                  </p>
                </div>
                {currentPermissions.tomarAsistencia && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={handleMarkAllPresent}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 text-xs font-bold border border-slate-700"
                    >
                      Todos Presentes
                    </button>
                    <button
                      onClick={handleSaveAttendanceSheet}
                      className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow-lg shadow-sky-500/20"
                    >
                      <Save className="w-4 h-4" />
                      Guardar Asistencia
                    </button>
                  </div>
                )}
              </div>
              <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                {bandStudents.map((est) => {
                  const att = getStudentAttendance(est.id);
                  return (
                    <div
                      key={est.id}
                      className="p-3 rounded-xl bg-[#060D1A] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-sky-400">
                            {est.numeroIntegrante}
                          </span>
                          <span className="text-xs font-bold text-white truncate">
                            {est.nombreCompleto}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {est.instrumento} • {est.seccion}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(
                          [
                            {
                              id: 'Presente',
                              icon: CheckCircle2,
                              activeCls: 'bg-emerald-500 text-slate-950 border-emerald-400',
                            },
                            {
                              id: 'Retraso',
                              icon: Clock,
                              activeCls: 'bg-amber-500 text-slate-950 border-amber-400',
                            },
                            {
                              id: 'Justificado',
                              icon: AlertCircle,
                              activeCls: 'bg-sky-500 text-slate-950 border-sky-400',
                            },
                            {
                              id: 'Ausente',
                              icon: XCircle,
                              activeCls: 'bg-rose-500 text-white border-rose-400',
                            },
                          ] as const
                        ).map((st) => {
                          const Icon = st.icon;
                          const isCurrent = att.estado === st.id;
                          return (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => handleSetAttendance(est.id, st.id)}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border flex items-center gap-1 transition ${                                isCurrent                                  ? st.activeCls                                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'                              }`}
                            >
                              <Icon className="w-3 h-3" />
                              {st.id}
                            </button>
                          );
                        })}
                        <input
                          type="text"
                          value={att.nota}
                          onChange={(e) => handleSetNote(est.id, e.target.value)}
                          placeholder="Nota..."
                          className="w-28 px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-white focus:border-sky-400 focus:outline-none"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>
      {/* Modal Crear / Editar Ensayo */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-slate-700 rounded-2xl max-w-xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <h3 className="text-lg font-extrabold text-white">
                {form.id ? 'Editar Ensayo' : 'Programar Nuevo Ensayo'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Fecha *</label>
                  <input
                    type="date"
                    required
                    value={form.fecha}
                    onChange={(e) => setForm({ ...form, fecha: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Hora Inicio *</label>
                  <input
                    type="time"
                    required
                    value={form.horaInicio}
                    onChange={(e) => setForm({ ...form, horaInicio: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Hora Fin *</label>
                  <input
                    type="time"
                    required
                    value={form.horaFin}
                    onChange={(e) => setForm({ ...form, horaFin: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Banda *</label>
                  <select
                    value={form.bandaId}
                    onChange={(e) => setForm({ ...form, bandaId: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  >
                    {db.bandas.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Sección Convocada *</label>
                  <select
                    value={form.seccion}
                    onChange={(e) => setForm({ ...form, seccion: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  >
                    <option value="Banda Completa">Banda Completa</option>
                    <option value="Viento Metal">Viento Metal</option>
                    <option value="Viento Madera">Viento Madera</option>
                    <option value="Batería / Percusión">Batería / Percusión</option>
                    <option value="Ensamble Pit">Ensamble Pit</option>
                    <option value="Guardia de Honor">Guardia de Honor</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Lugar de Ensayo *</label>
                <input
                  type="text"
                  required
                  value={form.lugar}
                  onChange={(e) => setForm({ ...form, lugar: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Objetivo del Ensayo *</label>
                <input
                  type="text"
                  required
                  value={form.objetivo}
                  onChange={(e) => setForm({ ...form, objetivo: e.target.value })}
                  placeholder="Ej. Montaje de Escenas 1 a 3 y afinación de metales"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Cronograma de Actividades (una por línea: Hora - Actividad)
                </label>
                <textarea
                  rows={3}
                  value={activitiesInput}
                  onChange={(e) => setActivitiesInput(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Observaciones</label>
                <textarea
                  rows={2}
                  value={form.observaciones}
                  onChange={(e) => setForm({ ...form, observaciones: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sky-500 text-slate-950 font-bold"
                >
                  Guardar Ensayo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
