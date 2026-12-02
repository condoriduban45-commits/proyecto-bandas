import React, { useMemo, useState } from 'react';
import {
  Users,
  Plus,
  Search,
  Filter,
  FileSpreadsheet,
  FileText,
  Edit3,
  Trash2,
  Layers,
  List,
  X,
  Upload,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { mediaApi } from '../services/api';
import { Estudiante, SeccionBanda } from '../types';
import { SECTION_COLORS } from '../utils/formationGenerators';
import { exportPrintablePDFReport, exportToExcelCSV } from '../utils/exportHelpers';
const SECCIONES: SeccionBanda[] = [
  'Viento Metal',
  'Viento Madera',
  'Batería / Percusión',
  'Ensamble Pit',
  'Guardia de Honor',
  'Bastoneras / Dirección',
];
export const EstudiantesModule: React.FC = () => {
  const {
    db,
    backendMode,
    selectedBandaId,
    currentPermissions,
    saveEstudiante,
    deleteEstudiante,
    notify,
  } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSeccion, setFilterSeccion] = useState<string>('todas');
  const [filterInstrumento, setFilterInstrumento] = useState<string>('todos');
  const [filterEstado, setFilterEstado] = useState<string>('todos');
  const [viewMode, setViewMode] = useState<'tabla' | 'secciones'>('tabla');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<Omit<Estudiante, 'id'> & { id?: string }>({
    bandaId: selectedBandaId === 'todas' ? db.bandas[0]?.id || 'banda-1' : selectedBandaId,
    numeroIntegrante: 'T-04',
    nombreCompleto: '',
    fotografia: '',
    edad: 16,
    curso: '5to de Secundaria A',
    instrumento: 'Trompeta Si♭',
    seccion: 'Viento Metal',
    fechaIngreso: new Date().toISOString().slice(0, 10),
    observaciones: '',
    estado: 'Activo',
  });
  const baseList = useMemo(() => {
    return db.estudiantes.filter((e) => {
      if (selectedBandaId !== 'todas' && e.bandaId !== selectedBandaId) return false;
      if (filterSeccion !== 'todas' && e.seccion !== filterSeccion) return false;
      if (filterInstrumento !== 'todos' && e.instrumento !== filterInstrumento) return false;
      if (filterEstado !== 'todos' && e.estado !== filterEstado) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        return (
          e.nombreCompleto.toLowerCase().includes(q) ||
          e.numeroIntegrante.toLowerCase().includes(q) ||
          e.instrumento.toLowerCase().includes(q) ||
          e.curso.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [db.estudiantes, selectedBandaId, filterSeccion, filterInstrumento, filterEstado, searchTerm]);
  const uniqueInstruments = useMemo(() => {
    const set = new Set(db.estudiantes.map((e) => e.instrumento));
    return Array.from(set);
  }, [db.estudiantes]);
  const openCreateModal = () => {
    const nextNum = `M-${String(db.estudiantes.length + 1).padStart(2, '0')}`;
    setForm({
      bandaId: selectedBandaId === 'todas' ? db.bandas[0]?.id || 'banda-1' : selectedBandaId,
      numeroIntegrante: nextNum,
      nombreCompleto: '',
      fotografia: '',
      edad: 16,
      curso: '5to de Secundaria A',
      instrumento: 'Trompeta Si♭',
      seccion: 'Viento Metal',
      fechaIngreso: new Date().toISOString().slice(0, 10),
      observaciones: '',
      estado: 'Activo',
    });
    setShowModal(true);
  };
  const openEditModal = (est: Estudiante) => {
    setForm({ ...est });
    setShowModal(true);
  };
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (backendMode === 'neon') {
      try {
        const res = await mediaApi.upload(file, 'foto_estudiante');
        setForm((prev) => ({ ...prev, fotografia: res.data.url }));
        notify('Fotografía subida al servidor correctamente.', 'info');
        return;
      } catch {
        // Fallback to DataURL if upload fails
      }
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, fotografia: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nombreCompleto.trim() || !form.numeroIntegrante.trim()) return;
    saveEstudiante(form);
    setShowModal(false);
  };
  const handleExportExcel = () => {
    exportToExcelCSV(
      'plantilla_estudiantes_banda.csv',
      [
        'Número Integrante',
        'Nombre Completo',
        'Edad',
        'Curso',
        'Instrumento',
        'Sección',
        'Fecha Ingreso',
        'Estado',
        'Banda',
        'Observaciones',
      ],
      baseList.map((e) => [
        e.numeroIntegrante,
        e.nombreCompleto,
        e.edad,
        e.curso,
        e.instrumento,
        e.seccion,
        e.fechaIngreso,
        e.estado,
        db.bandas.find((b) => b.id === e.bandaId)?.nombre || '',
        e.observaciones,
      ])
    );
    notify('Lista de estudiantes exportada a Excel (.csv)', 'exito');
  };
  const handleExportPDF = () => {
    const activeBandaName =
      selectedBandaId === 'todas'
        ? 'Todas las Bandas Registradas'
        : db.bandas.find((b) => b.id === selectedBandaId)?.nombre || '';
    exportPrintablePDFReport({
      title: 'Nómina Oficial de Estudiantes Integrantes',
      subtitle: 'Registro general de músicos, secciones e instrumentos asignados',
      bandName: activeBandaName,
      headers: [
        'N°',
        'Nombre Completo',
        'Edad',
        'Curso',
        'Instrumento',
        'Sección',
        'Ingreso',
        'Estado',
      ],
      rows: baseList.map((e) => [
        e.numeroIntegrante,
        e.nombreCompleto,
        e.edad,
        e.curso,
        e.instrumento,
        e.seccion,
        e.fechaIngreso,
        e.estado,
      ]),
      summaryItems: [
        { label: 'Total Listados', value: baseList.length },
        { label: 'Activos', value: baseList.filter((x) => x.estado === 'Activo').length },
        { label: 'Viento Metal', value: baseList.filter((x) => x.seccion === 'Viento Metal').length },
        { label: 'Percusión', value: baseList.filter((x) => x.seccion === 'Batería / Percusión').length },
      ],
    });
  };
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#0A1628] border border-slate-800 rounded-2xl p-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-sky-400">
            Módulo 5 • Plantilla Estudiantil
          </span>
          <h2 className="text-2xl font-extrabold text-white mt-1 flex items-center gap-2.5">
            <Users className="w-6 h-6 text-sky-400" />
            Gestión de Estudiantes e Integrantes
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Administra fichas individuales, instrumentos, cursos, secciones y exporta nóminas oficiales en PDF y Excel.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleExportPDF}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition"
          >
            <FileText className="w-4 h-4 text-rose-400" />
            Exportar PDF
          </button>
          <button
            onClick={handleExportExcel}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            Exportar Excel
          </button>
          {currentPermissions.gestionarEstudiantes && (
            <button
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-sky-500/20 transition"
            >
              <Plus className="w-4 h-4" />
              Registrar Estudiante
            </button>
          )}
        </div>
      </div>
      {/* Filters & Search Toolbar */}
      <div className="bg-[#0A1628] border border-slate-800 rounded-2xl p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nombre del estudiante, código (ej. T-01), curso o instrumento..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-xs text-white focus:border-sky-400 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="flex items-center gap-1.5 bg-[#060D1A] border border-slate-700 rounded-xl px-3 py-1.5">
            <Filter className="w-3.5 h-3.5 text-sky-400" />
            <select
              value={filterSeccion}
              onChange={(e) => setFilterSeccion(e.target.value)}
              className="bg-transparent text-white focus:outline-none"
            >
              <option value="todas" className="bg-[#0A1628]">Todas las Secciones</option>
              {SECCIONES.map((s) => (
                <option key={s} value={s} className="bg-[#0A1628]">
                  {s}
                </option>
              ))}
            </select>
          </div>
          <select
            value={filterInstrumento}
            onChange={(e) => setFilterInstrumento(e.target.value)}
            className="bg-[#060D1A] border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none"
          >
            <option value="todos">Todos los Instrumentos</option>
            {uniqueInstruments.map((inst) => (
              <option key={inst} value={inst}>
                {inst}
              </option>
            ))}
          </select>
          <select
            value={filterEstado}
            onChange={(e) => setFilterEstado(e.target.value)}
            className="bg-[#060D1A] border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none"
          >
            <option value="todos">Activos e Inactivos</option>
            <option value="Activo">Solo Activos</option>
            <option value="Inactivo">Solo Inactivos</option>
          </select>
          <div className="flex rounded-xl bg-[#060D1A] border border-slate-700 p-0.5">
            <button
              onClick={() => setViewMode('tabla')}
              className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition ${
                viewMode === 'tabla' ? 'bg-sky-500 text-slate-950 font-bold' : 'text-slate-400'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Lista
            </button>
            <button
              onClick={() => setViewMode('secciones')}
              className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition ${
                viewMode === 'secciones' ? 'bg-sky-500 text-slate-950 font-bold' : 'text-slate-400'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Por Secciones
            </button>
          </div>
        </div>
      </div>
      {/* View Mode: Table */}
      {viewMode === 'tabla' ? (
        <div className="bg-[#0A1628] border border-slate-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#060D1A] text-slate-400 border-b border-slate-800 uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4">Código</th>
                  <th className="py-3.5 px-4">Estudiante</th>
                  <th className="py-3.5 px-4">Edad / Curso</th>
                  <th className="py-3.5 px-4">Instrumento</th>
                  <th className="py-3.5 px-4">Sección</th>
                  <th className="py-3.5 px-4">Ingreso</th>
                  <th className="py-3.5 px-4">Estado</th>
                  <th className="py-3.5 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {baseList.map((est) => {
                  const initials = est.nombreCompleto
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2);
                  return (
                    <tr key={est.id} className="hover:bg-slate-900/60 transition">
                      <td className="py-3 px-4 font-mono font-bold text-sky-400">
                        {est.numeroIntegrante}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          {est.fotografia ? (
                            <img
                              src={est.fotografia}
                              alt={est.nombreCompleto}
                              className="w-9 h-9 rounded-full object-cover border border-sky-400"
                            />
                          ) : (
                            <div
                              className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-slate-950 text-xs"
                              style={{ backgroundColor: SECTION_COLORS[est.seccion] }}
                            >
                              {initials}
                            </div>
                          )}
                          <div>
                            <div className="font-bold text-white">{est.nombreCompleto}</div>
                            <div className="text-[11px] text-slate-400 line-clamp-1">
                              {est.observaciones || 'Sin observaciones'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-300">
                        <div>{est.edad} años</div>
                        <div className="text-[11px] text-slate-400">{est.curso}</div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-white">{est.instrumento}</td>
                      <td className="py-3 px-4">
                        <span
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold"
                          style={{
                            backgroundColor: `${SECTION_COLORS[est.seccion]}20`,
                            color: SECTION_COLORS[est.seccion],
                          }}
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: SECTION_COLORS[est.seccion] }}
                          />
                          {est.seccion}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-400 font-mono">{est.fechaIngreso}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            est.estado === 'Activo'
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                              : 'bg-slate-700/40 text-slate-400 border-slate-600'
                          }`}
                        >
                          {est.estado}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {currentPermissions.gestionarEstudiantes && (
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => openEditModal(est)}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400"
                              title="Editar Estudiante"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => deleteEstudiante(est.id)}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-rose-400"
                              title="Eliminar Estudiante"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* View Mode: Grouped by Sections */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {SECCIONES.map((sec) => {
            const members = baseList.filter((e) => e.seccion === sec);
            return (
              <div
                key={sec}
                className="rounded-2xl bg-[#0A1628] border border-slate-800 p-5 flex flex-col"
              >
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-3.5 h-3.5 rounded-full"
                      style={{ backgroundColor: SECTION_COLORS[sec] }}
                    />
                    <h3 className="text-sm font-extrabold text-white">{sec}</h3>
                  </div>
                  <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-[#060D1A] border border-slate-700 text-sky-300">
                    {members.length} integrantes
                  </span>
                </div>
                {members.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    No hay integrantes registrados en esta sección con el filtro actual.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {members.map((m) => (
                      <div
                        key={m.id}
                        className="p-3 rounded-xl bg-[#060D1A] border border-slate-800/90 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="px-2 py-1 rounded-lg font-mono text-xs font-bold text-slate-950 shrink-0"
                            style={{ backgroundColor: SECTION_COLORS[sec] }}
                          >
                            {m.numeroIntegrante}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">
                              {m.nombreCompleto}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {m.instrumento} • {m.curso} ({m.edad} años)
                            </div>
                          </div>
                        </div>
                        {currentPermissions.gestionarEstudiantes && (
                          <button
                            onClick={() => openEditModal(m)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 shrink-0"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {/* Modal: Registrar / Editar Estudiante */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-slate-700 rounded-2xl max-w-2xl w-full p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <h3 className="text-lg font-extrabold text-white">
                {form.id ? 'Editar Ficha de Estudiante' : 'Registrar Nuevo Estudiante'}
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
                  <label className="block font-bold text-slate-300 mb-1">
                    Banda Asignada *
                  </label>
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
                  <label className="block font-bold text-slate-300 mb-1">
                    N° de Integrante (Código) *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.numeroIntegrante}
                    onChange={(e) => setForm({ ...form, numeroIntegrante: e.target.value })}
                    placeholder="Ej. T-01, S-02, P-01"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Estado del Integrante
                  </label>
                  <select
                    value={form.estado}
                    onChange={(e) =>
                      setForm({ ...form, estado: e.target.value as 'Activo' | 'Inactivo' })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  >
                    <option value="Activo">Activo</option>
                    <option value="Inactivo">Inactivo</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-300 mb-1">
                    Nombre Completo del Estudiante *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.nombreCompleto}
                    onChange={(e) => setForm({ ...form, nombreCompleto: e.target.value })}
                    placeholder="Apellidos y Nombres"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Edad (Años) *
                  </label>
                  <input
                    type="number"
                    min={7}
                    max={30}
                    required
                    value={form.edad}
                    onChange={(e) => setForm({ ...form, edad: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Curso / Grado Escolar *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.curso}
                    onChange={(e) => setForm({ ...form, curso: e.target.value })}
                    placeholder="Ej. 5to de Secundaria A"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Sección de la Banda *
                  </label>
                  <select
                    value={form.seccion}
                    onChange={(e) =>
                      setForm({ ...form, seccion: e.target.value as SeccionBanda })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  >
                    {SECCIONES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Instrumento Musical *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.instrumento}
                    onChange={(e) => setForm({ ...form, instrumento: e.target.value })}
                    placeholder="Ej. Trompeta Si♭"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Fecha de Ingreso a la Banda
                  </label>
                  <input
                    type="date"
                    value={form.fechaIngreso}
                    onChange={(e) => setForm({ ...form, fechaIngreso: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Fotografía del Estudiante (Opcional)
                  </label>
                  <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#060D1A] border border-dashed border-slate-600 hover:border-sky-400 cursor-pointer text-slate-300">
                    <Upload className="w-4 h-4 text-sky-400" />
                    <span>{form.fotografia ? 'Fotografía cargada ✓' : 'Subir imagen JPG/PNG'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Observaciones Pedagógicas / Musicales
                </label>
                <textarea
                  rows={2}
                  value={form.observaciones}
                  onChange={(e) => setForm({ ...form, observaciones: e.target.value })}
                  placeholder="Nivel de lectura, rol solista, observaciones médicas o de marcha..."
                  className="w-full px-3.5 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                />
              </div>
              <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold"
                >
                  Guardar Estudiante
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
