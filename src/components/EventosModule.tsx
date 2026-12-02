import React, { useMemo, useState } from 'react';
import {
  Trophy,
  Plus,
  Calendar,
  MapPin,
  Building2,
  Music,
  Shirt,
  Users,
  Edit3,
  Trash2,
  FileText,
  FileSpreadsheet,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { EventoPresentacion } from '../types';
import { exportPrintablePDFReport, exportToExcelCSV } from '../utils/exportHelpers';
export const EventosModule: React.FC = () => {
  const {
    db,
    selectedBandaId,
    currentPermissions,
    saveEvento,
    deleteEvento,
    notify,
  } = useApp();
  const [showModal, setShowModal] = useState(false);
  const [programaInput, setProgramaInput] = useState('');
  const [form, setForm] = useState<Omit<EventoPresentacion, 'id'> & { id?: string }>({
    bandaId: db.bandas[0]?.id || 'banda-1',
    nombre: '',
    fecha: '2026-12-10',
    hora: '10:00',
    ubicacion: '',
    institucionOrganizadora: '',
    programaMusical: [],
    ordenPresentacion: 'Turno #1',
    integrantesParticipantes: 60,
    uniformesNecesarios: 'Uniforme de Gala Azul Marino Imperial',
    instrumentosNecesarios: 'Plantilla completa de Vientos, Batería y Banderas',
    estado: 'Confirmado',
    observaciones: '',
  });
  const filteredEventos = useMemo(() => {
    return db.eventos.filter(
      (e) => selectedBandaId === 'todas' || e.bandaId === selectedBandaId
    );
  }, [db.eventos, selectedBandaId]);
  const openCreateModal = () => {
    setForm({
      bandaId: selectedBandaId === 'todas' ? db.bandas[0]?.id || 'banda-1' : selectedBandaId,
      nombre: '',
      fecha: new Date().toISOString().slice(0, 10),
      hora: '10:00',
      ubicacion: 'Estadio / Teatro Municipal',
      institucionOrganizadora: 'Ministerio / Federación de Bandas',
      programaMusical: [],
      ordenPresentacion: 'Turno #3 (11:00 AM)',
      integrantesParticipantes: 55,
      uniformesNecesarios: 'Uniforme de Gala Azul Marino con Cordones Celestes',
      instrumentosNecesarios: 'Vientos Metales, Maderas, Batería de Marcha y Guardia de Honor',
      estado: 'Confirmado',
      observaciones: '',
    });
    setProgramaInput(
      db.repertorios
        .slice(0, 3)
        .map((r) => r.titulo)
        .join('\n')
    );
    setShowModal(true);
  };
  const openEditModal = (evt: EventoPresentacion) => {
    setForm({ ...evt });
    setProgramaInput(evt.programaMusical.join('\n'));
    setShowModal(true);
  };
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nombre.trim()) return;
    const prog = programaInput
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    saveEvento({ ...form, programaMusical: prog });
    setShowModal(false);
  };
  const handleExportPDF = () => {
    exportPrintablePDFReport({
      title: 'Cronograma Oficial de Presentaciones y Eventos',
      subtitle: 'Logística de presentaciones, programas musicales, uniformes y dotación instrumental',
      headers: [
        'Evento',
        'Fecha / Hora',
        'Ubicación',
        'Organizador',
        'Orden',
        'Integrantes',
        'Uniforme',
      ],
      rows: filteredEventos.map((e) => [
        e.nombre,
        `${e.fecha} ${e.hora}`,
        e.ubicacion,
        e.institucionOrganizadora,
        e.ordenPresentacion,
        e.integrantesParticipantes,
        e.uniformesNecesarios,
      ]),
    });
  };
  const handleExportExcel = () => {
    exportToExcelCSV(
      'presentaciones_y_eventos_mbm.csv',
      [
        'Evento',
        'Fecha',
        'Hora',
        'Ubicación',
        'Organizador',
        'Orden Presentación',
        'Integrantes',
        'Uniformes',
        'Instrumentos',
        'Programa Musical',
      ],
      filteredEventos.map((e) => [
        e.nombre,
        e.fecha,
        e.hora,
        e.ubicacion,
        e.institucionOrganizadora,
        e.ordenPresentacion,
        e.integrantesParticipantes,
        e.uniformesNecesarios,
        e.instrumentosNecesarios,
        e.programaMusical.join(' | '),
      ])
    );
    notify('Calendario de eventos exportado a Excel (.csv)', 'exito');
  };
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#0A1628] border border-slate-800 rounded-2xl p-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-sky-400">
            Módulo 10 • Logística de Concursos y Conciertos
          </span>
          <h2 className="text-2xl font-extrabold text-white mt-1 flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-amber-400" />
            Presentaciones, Desfiles y Eventos
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Organiza programas musicales, órdenes de salida, uniformes reglamentarios e instrumentos requeridos para cada evento.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleExportPDF}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-bold flex items-center gap-1.5"
          >
            <FileText className="w-4 h-4 text-rose-400" />
            Exportar PDF
          </button>
          <button
            onClick={handleExportExcel}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-bold flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            Exportar Excel
          </button>
          {currentPermissions.gestionarEventos && (
            <button
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-sky-500/20"
            >
              <Plus className="w-4 h-4" />
              Registrar Presentación
            </button>
          )}
        </div>
      </div>
      {/* Events Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredEventos.map((evt) => {
          const banda = db.bandas.find((b) => b.id === evt.bandaId);
          return (
            <div
              key={evt.id}
              className="rounded-2xl bg-[#0A1628] border border-slate-800 hover:border-sky-500/40 p-6 flex flex-col justify-between transition"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    {evt.fecha} • {evt.hora} hrs
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    {evt.estado}
                  </span>
                </div>
                <h3 className="text-xl font-extrabold text-white mt-3">{evt.nombre}</h3>
                <p className="text-xs text-sky-400 font-semibold mt-0.5">{banda?.nombre}</p>
                <div className="mt-4 space-y-2 text-xs text-slate-300 bg-[#060D1A] p-4 rounded-xl border border-slate-800">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Ubicación:</strong> {evt.ubicacion}
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Building2 className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Institución organizadora:</strong> {evt.institucionOrganizadora}
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Users className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Orden y Participantes:</strong> {evt.ordenPresentacion} ({evt.integrantesParticipantes} integrantes convocados)
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Shirt className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Uniformes necesarios:</strong> {evt.uniformesNecesarios}
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Music className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Instrumentos necesarios:</strong> {evt.instrumentosNecesarios}
                    </span>
                  </div>
                </div>
                {/* Programa Musical */}
                <div className="mt-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Programa Musical de la Presentación:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {evt.programaMusical.map((pieza, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-[#060D1A] border border-sky-500/30 text-xs text-sky-200 font-medium"
                      >
                        {idx + 1}. {pieza}
                      </span>
                    ))}
                  </div>
                </div>
                {evt.observaciones && (
                  <p className="mt-3 text-xs text-slate-400 italic">
                    Nota logística: {evt.observaciones}
                  </p>
                )}
              </div>
              {currentPermissions.gestionarEventos && (
                <div className="mt-5 pt-3 border-t border-slate-800 flex justify-end gap-2">
                  <button
                    onClick={() => openEditModal(evt)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 text-xs font-bold flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Editar
                  </button>
                  <button
                    onClick={() => deleteEvento(evt.id)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-rose-400 text-xs font-bold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Eliminar
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {/* Modal Crear / Editar Presentación */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-slate-700 rounded-2xl max-w-2xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <h3 className="text-lg font-extrabold text-white">
                {form.id ? 'Editar Presentación / Evento' : 'Registrar Nueva Presentación'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Nombre del Evento *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.nombre}
                    onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Institución Organizadora *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.institucionOrganizadora}
                    onChange={(e) =>
                      setForm({ ...form, institucionOrganizadora: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Fecha *</label>
                  <input
                    type="date"
                    required
                    value={form.fecha}
                    onChange={(e) => setForm({ ...form, fecha: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Hora *</label>
                  <input
                    type="time"
                    required
                    value={form.hora}
                    onChange={(e) => setForm({ ...form, hora: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Integrantes Participantes
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={300}
                    value={form.integrantesParticipantes}
                    onChange={(e) =>
                      setForm({ ...form, integrantesParticipantes: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Ubicación *</label>
                  <input
                    type="text"
                    required
                    value={form.ubicacion}
                    onChange={(e) => setForm({ ...form, ubicacion: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Orden de Presentación
                  </label>
                  <input
                    type="text"
                    value={form.ordenPresentacion}
                    onChange={(e) => setForm({ ...form, ordenPresentacion: e.target.value })}
                    placeholder="Turno #4 (11:30 AM)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Uniformes Necesarios *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.uniformesNecesarios}
                    onChange={(e) => setForm({ ...form, uniformesNecesarios: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Instrumentos Necesarios *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.instrumentosNecesarios}
                    onChange={(e) =>
                      setForm({ ...form, instrumentosNecesarios: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Programa Musical (una obra por línea)
                </label>
                <textarea
                  rows={3}
                  value={programaInput}
                  onChange={(e) => setProgramaInput(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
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
                  Guardar Presentación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
