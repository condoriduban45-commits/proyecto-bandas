import React, { useMemo, useState } from 'react';
import {
  Wrench,
  Plus,
  Search,
  Edit3,
  Trash2,
  FileSpreadsheet,
  FileText,
  CheckCircle2,
  UserCheck,
  AlertTriangle,
  XOctagon,
  History,
  RotateCcw,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { EstadoInstrumento, Instrumento, TipoInstrumento } from '../types';
import { exportPrintablePDFReport, exportToExcelCSV } from '../utils/exportHelpers';
const TIPOS_INSTRUMENTO: TipoInstrumento[] = [
  'Viento Metal',
  'Viento Madera',
  'Percusión de Marcha',
  'Percusión Sinfónica',
  'Guardia / Accesorios',
];
export const InstrumentosModule: React.FC = () => {
  const {
    db,
    selectedBandaId,
    currentPermissions,
    saveInstrumento,
    returnInstrumento,
    deleteInstrumento,
    notify,
  } = useApp();
  const [search, setSearch] = useState('');
  const [filterEstado, setFilterEstado] = useState<string>('todos');
  const [filterTipo, setFilterTipo] = useState<string>('todos');
  const [showModal, setShowModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [form, setForm] = useState<Omit<Instrumento, 'id'> & { id?: string }>({
    bandaId: selectedBandaId === 'todas' ? db.bandas[0]?.id || 'banda-1' : selectedBandaId,
    nombre: '',
    tipo: 'Viento Metal',
    marca: 'Yamaha',
    modelo: '',
    numeroSerie: '',
    estado: 'Disponible',
    responsableId: '',
    responsableNombre: 'En Almacén Central',
    fechaAsignacion: '',
    observaciones: '',
  });
  const filteredList = useMemo(() => {
    return db.instrumentos.filter((i) => {
      if (selectedBandaId !== 'todas' && i.bandaId !== selectedBandaId) return false;
      if (filterEstado !== 'todos' && i.estado !== filterEstado) return false;
      if (filterTipo !== 'todos' && i.tipo !== filterTipo) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          i.nombre.toLowerCase().includes(q) ||
          i.marca.toLowerCase().includes(q) ||
          i.modelo.toLowerCase().includes(q) ||
          i.numeroSerie.toLowerCase().includes(q) ||
          i.responsableNombre.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [db.instrumentos, selectedBandaId, filterEstado, filterTipo, search]);
  const counts = useMemo(() => {
    const base =
      selectedBandaId === 'todas'
        ? db.instrumentos
        : db.instrumentos.filter((i) => i.bandaId === selectedBandaId);
    return {
      total: base.length,
      disponibles: base.filter((i) => i.estado === 'Disponible').length,
      prestados: base.filter((i) => i.estado === 'Prestado').length,
      mantenimiento: base.filter((i) => i.estado === 'En Mantenimiento').length,
      danados: base.filter((i) => i.estado === 'Dañado').length,
    };
  }, [db.instrumentos, selectedBandaId]);
  const openCreateModal = () => {
    setForm({
      bandaId: selectedBandaId === 'todas' ? db.bandas[0]?.id || 'banda-1' : selectedBandaId,
      nombre: '',
      tipo: 'Viento Metal',
      marca: 'Yamaha',
      modelo: 'YTR-4335GII',
      numeroSerie: `MBM-${Math.floor(10000 + Math.random() * 90000)}`,
      estado: 'Disponible',
      responsableId: '',
      responsableNombre: 'En Almacén Central',
      fechaAsignacion: new Date().toISOString().slice(0, 10),
      observaciones: '',
    });
    setShowModal(true);
  };
  const openEditModal = (inst: Instrumento) => {
    setForm({ ...inst });
    setShowModal(true);
  };
  const handleResponsableChange = (estId: string) => {
    if (!estId) {
      setForm((prev) => ({
        ...prev,
        responsableId: '',
        responsableNombre: 'En Almacén Central',
        estado: prev.estado === 'Prestado' ? 'Disponible' : prev.estado,
      }));
      return;
    }
    const found = db.estudiantes.find((e) => e.id === estId);
    if (found) {
      setForm((prev) => ({
        ...prev,
        responsableId: found.id,
        responsableNombre: found.nombreCompleto,
        estado: 'Prestado',
        fechaAsignacion: prev.fechaAsignacion || new Date().toISOString().slice(0, 10),
      }));
    }
  };
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nombre.trim() || !form.numeroSerie.trim()) return;
    saveInstrumento(form);
    setShowModal(false);
  };
  const handleExportExcel = () => {
    exportToExcelCSV(
      'inventario_instrumentos_mbm.csv',
      [
        'Instrumento',
        'Tipo',
        'Marca',
        'Modelo',
        'Número de Serie',
        'Estado',
        'Responsable',
        'Fecha Asignación',
        'Observaciones',
      ],
      filteredList.map((i) => [
        i.nombre,
        i.tipo,
        i.marca,
        i.modelo,
        i.numeroSerie,
        i.estado,
        i.responsableNombre,
        i.fechaAsignacion || '-',
        i.observaciones,
      ])
    );
    notify('Inventario exportado a Excel (.csv)', 'exito');
  };
  const handleExportPDF = () => {
    exportPrintablePDFReport({
      title: 'Inventario General y Estado de Instrumentos',
      subtitle: 'Control patrimonial de instrumentos disponibles, prestados, dañados y en mantenimiento',
      headers: [
        'Instrumento',
        'Tipo',
        'Marca / Modelo',
        'N° Serie',
        'Estado',
        'Responsable',
        'Asignación',
      ],
      rows: filteredList.map((i) => [
        i.nombre,
        i.tipo,
        `${i.marca} ${i.modelo}`,
        i.numeroSerie,
        i.estado,
        i.responsableNombre,
        i.fechaAsignacion || '-',
      ]),
      summaryItems: [
        { label: 'Total Inventario', value: counts.total },
        { label: 'Disponibles', value: counts.disponibles },
        { label: 'Prestados', value: counts.prestados },
        { label: 'En Mantenimiento / Dañados', value: counts.mantenimiento + counts.danados },
      ],
    });
  };
  const statusBadge = (estado: EstadoInstrumento) => {
    switch (estado) {
      case 'Disponible':
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
      case 'Prestado':
        return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
      case 'En Mantenimiento':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
      case 'Dañado':
        return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    }
  };
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#0A1628] border border-slate-800 rounded-2xl p-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-sky-400">
            Módulo 6 • Patrimonio Musical
          </span>
          <h2 className="text-2xl font-extrabold text-white mt-1 flex items-center gap-2.5">
            <Wrench className="w-6 h-6 text-sky-400" />
            Control e Inventario de Instrumentos
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Registra marcas, modelos, números de serie, asignación a estudiantes y estado de mantenimiento.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setShowHistoryModal(true)}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 text-xs font-bold flex items-center gap-1.5"
          >
            <History className="w-4 h-4" />
            Historial de Asignaciones ({db.asignaciones.length})
          </button>
          <button
            onClick={handleExportPDF}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-bold flex items-center gap-1.5"
          >
            <FileText className="w-4 h-4 text-rose-400" />
            PDF
          </button>
          <button
            onClick={handleExportExcel}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-bold flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            Excel
          </button>
          {currentPermissions.gestionarInstrumentos && (
            <button
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-sky-500/20"
            >
              <Plus className="w-4 h-4" />
              Registrar Instrumento
            </button>
          )}
        </div>
      </div>
      {/* 4 State Counter Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Disponibles en Almacén',
            val: counts.disponibles,
            key: 'Disponible',
            icon: CheckCircle2,
            cls: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
          },
          {
            label: 'Prestados a Estudiantes',
            val: counts.prestados,
            key: 'Prestado',
            icon: UserCheck,
            cls: 'text-sky-400 border-sky-500/30 bg-sky-500/10',
          },
          {
            label: 'En Mantenimiento',
            val: counts.mantenimiento,
            key: 'En Mantenimiento',
            icon: AlertTriangle,
            cls: 'text-amber-400 border-amber-500/30 bg-amber-500/10',
          },
          {
            label: 'Dañados / En Taller',
            val: counts.danados,
            key: 'Dañado',
            icon: XOctagon,
            cls: 'text-rose-400 border-rose-500/30 bg-rose-500/10',
          },
        ].map((card) => {
          const Icon = card.icon;
          const active = filterEstado === card.key;
          return (
            <button
              key={card.key}
              onClick={() => setFilterEstado(active ? 'todos' : card.key)}
              className={`text-left p-4 rounded-2xl bg-[#0A1628] border transition flex items-center justify-between ${                active ? 'border-sky-400 ring-1 ring-sky-400' : 'border-slate-800 hover:border-slate-700'              }`}
            >
              <div>
                <div className="text-xs text-slate-400 font-semibold">{card.label}</div>
                <div className="text-2xl font-black text-white mt-1">{card.val}</div>
              </div>
              <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${card.cls}`}>
                <Icon className="w-5 h-5" />
              </div>
            </button>
          );
        })}
      </div>
      {/* Search & Filters */}
      <div className="bg-[#0A1628] border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, marca, modelo, número de serie o estudiante responsable..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-xs text-white focus:border-sky-400 focus:outline-none"
          />
        </div>
        <select
          value={filterTipo}
          onChange={(e) => setFilterTipo(e.target.value)}
          className="bg-[#060D1A] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
        >
          <option value="todos">Todos los Tipos</option>
          {TIPOS_INSTRUMENTO.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          value={filterEstado}
          onChange={(e) => setFilterEstado(e.target.value)}
          className="bg-[#060D1A] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
        >
          <option value="todos">Todos los Estados</option>
          <option value="Disponible">Disponible</option>
          <option value="Prestado">Prestado</option>
          <option value="En Mantenimiento">En Mantenimiento</option>
          <option value="Dañado">Dañado</option>
        </select>
      </div>
      {/* Table */}
      <div className="bg-[#0A1628] border border-slate-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#060D1A] text-slate-400 border-b border-slate-800 uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4">N° de Serie</th>
                <th className="py-3.5 px-4">Instrumento / Tipo</th>
                <th className="py-3.5 px-4">Marca y Modelo</th>
                <th className="py-3.5 px-4">Estado</th>
                <th className="py-3.5 px-4">Estudiante Responsable</th>
                <th className="py-3.5 px-4">Fecha Asignación</th>
                <th className="py-3.5 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredList.map((inst) => (
                <tr key={inst.id} className="hover:bg-slate-900/60 transition">
                  <td className="py-3 px-4 font-mono font-bold text-sky-400">{inst.numeroSerie}</td>
                  <td className="py-3 px-4">
                    <div className="font-bold text-white">{inst.nombre}</div>
                    <div className="text-[11px] text-slate-400">{inst.tipo}</div>
                  </td>
                  <td className="py-3 px-4 text-slate-200">
                    <span className="font-semibold">{inst.marca}</span> • {inst.modelo}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusBadge(
                        inst.estado
                      )}`}
                    >
                      {inst.estado}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-white">{inst.responsableNombre}</div>
                    {inst.observaciones && (
                      <div className="text-[11px] text-slate-400 line-clamp-1">
                        {inst.observaciones}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-400">
                    {inst.fechaAsignacion || '—'}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {currentPermissions.gestionarInstrumentos && (
                      <div className="inline-flex items-center gap-1">
                        {inst.estado === 'Prestado' && (
                          <button
                            onClick={() =>
                              returnInstrumento(inst.id, {
                                estadoInstrumentoFinal: 'Disponible',
                                estadoDevolucion: 'Óptimo',
                              })
                            }
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-emerald-500/20 text-emerald-400"
                            title="Registrar Devolución"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => openEditModal(inst)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400"
                          title="Editar / Asignar"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => deleteInstrumento(inst.id)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-rose-400"
                          title="Eliminar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {/* Modal: Registrar / Editar Instrumento */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-slate-700 rounded-2xl max-w-xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <h3 className="text-lg font-extrabold text-white">
                {form.id ? 'Editar / Asignar Instrumento' : 'Registrar Nuevo Instrumento'}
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
                    Nombre del Instrumento *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.nombre}
                    onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                    placeholder="Ej. Trompeta en Si♭"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Tipo / Familia *
                  </label>
                  <select
                    value={form.tipo}
                    onChange={(e) =>
                      setForm({ ...form, tipo: e.target.value as TipoInstrumento })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  >
                    {TIPOS_INSTRUMENTO.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Marca *</label>
                  <input
                    type="text"
                    required
                    value={form.marca}
                    onChange={(e) => setForm({ ...form, marca: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Modelo *</label>
                  <input
                    type="text"
                    required
                    value={form.modelo}
                    onChange={(e) => setForm({ ...form, modelo: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">N° de Serie *</label>
                  <input
                    type="text"
                    required
                    value={form.numeroSerie}
                    onChange={(e) => setForm({ ...form, numeroSerie: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Estado del Instrumento
                  </label>
                  <select
                    value={form.estado}
                    onChange={(e) =>
                      setForm({ ...form, estado: e.target.value as EstadoInstrumento })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  >
                    <option value="Disponible">Disponible</option>
                    <option value="Prestado">Prestado</option>
                    <option value="En Mantenimiento">En Mantenimiento</option>
                    <option value="Dañado">Dañado</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Estudiante Responsable (Asignación)
                  </label>
                  <select
                    value={form.responsableId}
                    onChange={(e) => handleResponsableChange(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  >
                    <option value="">— Sin asignar (En Almacén Central) —</option>
                    {db.estudiantes.map((est) => (
                      <option key={est.id} value={est.id}>
                        {est.numeroIntegrante} • {est.nombreCompleto} ({est.instrumento})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Fecha de Asignación / Revisión
                  </label>
                  <input
                    type="date"
                    value={form.fechaAsignacion}
                    onChange={(e) => setForm({ ...form, fechaAsignacion: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Banda Propietaria</label>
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
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Observaciones Técnicas (Boquilla, Estuche, Estado Físico)
                </label>
                <textarea
                  rows={2}
                  value={form.observaciones}
                  onChange={(e) => setForm({ ...form, observaciones: e.target.value })}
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
                  Guardar Instrumento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal: Historial de Asignaciones */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-slate-700 rounded-2xl max-w-2xl w-full p-6 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <h3 className="text-lg font-extrabold text-white">
                Bitácora de Asignaciones de Instrumentos
              </h3>
              <button
                onClick={() => setShowHistoryModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              {db.asignaciones.map((asg) => (
                <div
                  key={asg.id}
                  className="p-3.5 rounded-xl bg-[#060D1A] border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-bold text-white">
                      {asg.instrumentoNombre} <span className="text-sky-400 font-mono">({asg.numeroSerie})</span>
                    </div>
                    <div className="text-slate-300 mt-0.5">
                      Asignado a: <strong>{asg.estudianteNombre}</strong> • Entrega: {asg.estadoEntrega}
                      {asg.fechaDevolucion && (
                        <span className="text-emerald-400 ml-1">
                          • Devuelto: {asg.fechaDevolucion}
                        </span>
                      )}
                    </div>
                    {asg.observaciones && (
                      <div className="text-slate-400 text-[11px] mt-0.5">{asg.observaciones}</div>
                    )}
                  </div>
                  <span className="font-mono text-slate-400 shrink-0">{asg.fechaAsignacion}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
