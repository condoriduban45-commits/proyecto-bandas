import React, { useState } from 'react';
import {
  Flag,
  Plus,
  Edit3,
  Trash2,
  MapPin,
  Calendar,
  UserCheck,
  Users,
  Building2,
  CheckCircle2,
  Eye,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { Banda, EstadoBanda } from '../types';
import { validateDescriptiveText, validateFullName } from '../utils/validationRules';
const LOGO_EMOJIS = ['🎺', '🥁', '🎷', '🎼', '🎶', '🥁🎺🎵', '📯', '⚡', '🎯', '🏅'];
export const BandasModule: React.FC = () => {
  const {
    db,
    selectedBandaId,
    setSelectedBandaId,
    currentPermissions,
    saveBanda,
    deleteBanda,
    setActiveModule,
  } = useApp();
  const [showModal, setShowModal] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [detailBanda, setDetailBanda] = useState<Banda | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<Banda, 'id'> & { id?: string }>({
    nombre: '',
    institucion: '',
    logotipo: '🥁',
    ubicacion: '',
    fechaCreacion: '2026-02-01',
    descripcion: '',
    instructorResponsable: db.usuarios[0]?.nombre || 'Mtro. Alejandro Valdivia',
    cantidadMeta: 60,
    estado: 'Activa',
    colorDistintivo: '#38BDF8',
  });
  const openCreateModal = () => {
    setForm({
      nombre: '',
      institucion: '',
      logotipo: '🎺',
      ubicacion: 'La Paz, Bolivia',
      fechaCreacion: new Date().toISOString().slice(0, 10),
      descripcion: '',
      instructorResponsable: db.usuarios[0]?.nombre || 'Mtro. Alejandro Valdivia',
      cantidadMeta: 55,
      estado: 'Activa',
      colorDistintivo: '#38BDF8',
    });
    setFormError(null);
    setShowModal(true);
  };
  const openEditModal = (b: Banda) => {
    setForm({ ...b });
    setFormError(null);
    setShowModal(true);
  };
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const bandName = validateDescriptiveText(form.nombre, 'Nombre de la banda', 2, 150);
    if (!bandName.valid) {
      setFormError(bandName.error || 'Nombre de banda inválido.');
      return;
    }
    const instName = validateDescriptiveText(form.institucion, 'Institución educativa', 2, 180);
    if (!instName.valid) {
      setFormError(instName.error || 'Institución inválida.');
      return;
    }
    const locName = validateDescriptiveText(form.ubicacion, 'Ubicación', 2, 150);
    if (!locName.valid) {
      setFormError(locName.error || 'Ubicación inválida.');
      return;
    }
    const respName = validateFullName(form.instructorResponsable);
    if (!respName.valid) {
      setFormError(respName.error || 'Instructor responsable debe incluir nombre y apellido válidos.');
      return;
    }
    saveBanda({
      ...form,
      nombre: bandName.normalized,
      institucion: instName.normalized,
      ubicacion: locName.normalized,
      instructorResponsable: respName.normalized,
    });
    setShowModal(false);
  };
  const statusBadgeColor = (estado: EstadoBanda) => {
    switch (estado) {
      case 'Activa':
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40';
      case 'En Preparación':
        return 'bg-sky-500/15 text-sky-300 border-sky-500/40';
      case 'En Gira':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/40';
      case 'Inactiva':
        return 'bg-rose-500/15 text-rose-300 border-rose-500/40';
    }
  };
  return (
    <div className="space-y-4">
      {/* Compact Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0A1628] border border-slate-800 rounded-2xl px-5 py-4">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2.5">
            <Flag className="w-5 h-5 text-sky-400" />
            Gestión de Bandas ({db.bandas.length})
          </h2>
        </div>
        {currentPermissions.crearBandas && (
          <button
            onClick={openCreateModal}
            className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Registrar Nueva Banda
          </button>
        )}
      </div>
      {/* Band Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {db.bandas.map((banda) => {
          const countIntegrantes = db.estudiantes.filter((e) => e.bandaId === banda.id).length;
          const countInstrumentos = db.instrumentos.filter((i) => i.bandaId === banda.id).length;
          const countCoreografias = db.coreografias.filter((c) => c.bandaId === banda.id).length;
          const isSelected = selectedBandaId === banda.id;
          return (
            <div
              key={banda.id}
              className={`rounded-2xl bg-[#0A1628] border transition flex flex-col justify-between p-4 sm:p-5 ${
                isSelected
                  ? 'border-sky-400 shadow-lg shadow-sky-500/15'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div
                      className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl border border-white/15 shadow-inner"
                      style={{ backgroundColor: `${banda.colorDistintivo}22` }}
                    >
                      {banda.logotipo || '🎺'}
                    </div>
                    <div>
                      <span
                        className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${statusBadgeColor(                          banda.estado                        )}`}
                      >
                        {banda.estado}
                      </span>
                      <h3 className="text-lg font-extrabold text-white mt-1.5 leading-snug">
                        {banda.nombre}
                      </h3>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-slate-300 mt-3 leading-relaxed line-clamp-3">
                  {banda.descripcion}
                </p>
                <div className="mt-4 space-y-2 text-xs text-slate-300 bg-[#060D1A] rounded-xl p-3.5 border border-slate-800/80">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span className="truncate font-semibold">{banda.institucion}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span className="truncate">{banda.ubicacion}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span>Instructor: <strong>{banda.instructorResponsable}</strong></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span>Fundación: {banda.fechaCreacion}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>
                      Integrantes: <strong>{countIntegrantes} registrados</strong> (Cupo meta: {banda.cantidadMeta})
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                  <div className="p-2 rounded-lg bg-[#060D1A] border border-slate-800">
                    <div className="text-sm font-black text-white">{countIntegrantes}</div>
                    <div className="text-[10px] text-slate-400">Estudiantes</div>
                  </div>
                  <div className="p-2 rounded-lg bg-[#060D1A] border border-slate-800">
                    <div className="text-sm font-black text-white">{countInstrumentos}</div>
                    <div className="text-[10px] text-slate-400">Instrumentos</div>
                  </div>
                  <div className="p-2 rounded-lg bg-[#060D1A] border border-slate-800">
                    <div className="text-sm font-black text-white">{countCoreografias}</div>
                    <div className="text-[10px] text-slate-400">Coreografías</div>
                  </div>
                </div>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <button
                  onClick={() =>
                    setSelectedBandaId(isSelected ? 'todas' : banda.id)
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${                    isSelected                      ? 'bg-sky-500 text-slate-950'                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200'                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {isSelected ? 'Banda Filtrada Activa' : 'Filtrar por esta Banda'}
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setDetailBanda(banda)}
                    title="Consultar Ficha de Banda"
                    className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 transition"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  {currentPermissions.crearBandas && (
                    <button
                      onClick={() => openEditModal(banda)}
                      title="Editar Banda"
                      className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 transition"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  )}
                  {currentPermissions.eliminarBandas && db.bandas.length > 1 && (
                    <button
                      onClick={() => setConfirmDeleteId(banda.id)}
                      title="Eliminar Banda"
                      className="p-2 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-rose-400 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {/* Modal: Crear / Editar Banda */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-slate-700 rounded-2xl max-w-xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <h3 className="text-lg font-extrabold text-white">
                {form.id ? 'Editar Banda Estudiantil' : 'Registrar Nueva Banda Estudiantil'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 font-medium">
                  {formError}
                </div>
              )}
              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Logotipo / Emblema Oficial
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  {LOGO_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setForm({ ...form, logotipo: em })}
                      className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center border transition ${                        form.logotipo === em                          ? 'border-sky-400 bg-sky-500/20'                          : 'border-slate-700 bg-[#060D1A]'                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Nombre de la Banda *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.nombre}
                    onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                    placeholder="Ej. Banda Sinfónica San Andrés"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Institución Educativa *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.institucion}
                    onChange={(e) => setForm({ ...form, institucion: e.target.value })}
                    placeholder="Colegio / Instituto"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Ubicación / Ciudad *
                  </label>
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
                    Fecha de Creación
                  </label>
                  <input
                    type="date"
                    value={form.fechaCreacion}
                    onChange={(e) => setForm({ ...form, fechaCreacion: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Instructor Responsable
                  </label>
                  <input
                    type="text"
                    required
                    value={form.instructorResponsable}
                    onChange={(e) => setForm({ ...form, instructorResponsable: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Meta de Integrantes
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={300}
                    value={form.cantidadMeta}
                    onChange={(e) => setForm({ ...form, cantidadMeta: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Estado de la Banda
                  </label>
                  <select
                    value={form.estado}
                    onChange={(e) => setForm({ ...form, estado: e.target.value as EstadoBanda })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  >
                    <option value="Activa">Activa</option>
                    <option value="En Preparación">En Preparación</option>
                    <option value="En Gira">En Gira</option>
                    <option value="Inactiva">Inactiva</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Descripción e Historial Musical
                </label>
                <textarea
                  rows={3}
                  value={form.descripcion}
                  onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                  placeholder="Describe la categoría, estilo y logros de la banda..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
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
                  Guardar Banda
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Detail Consultation Modal */}
      {detailBanda && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-sky-500/40 rounded-2xl max-w-lg w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <div className="flex items-center gap-3">
                <span className="text-3xl">{detailBanda.logotipo}</span>
                <div>
                  <h3 className="text-lg font-extrabold text-white">{detailBanda.nombre}</h3>
                  <p className="text-xs text-sky-400">{detailBanda.institucion}</p>
                </div>
              </div>
              <button
                onClick={() => setDetailBanda(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              {detailBanda.descripcion}
            </p>
            <div className="space-y-2 text-xs text-slate-300 bg-[#060D1A] p-4 rounded-xl border border-slate-800">
              <div><strong>Ubicación:</strong> {detailBanda.ubicacion}</div>
              <div><strong>Fecha de creación:</strong> {detailBanda.fechaCreacion}</div>
              <div><strong>Instructor responsable:</strong> {detailBanda.instructorResponsable}</div>
              <div><strong>Estado actual:</strong> {detailBanda.estado}</div>
              <div>
                <strong>Integrantes activos:</strong>{' '}
                {db.estudiantes.filter((e) => e.bandaId === detailBanda.id).length} de {detailBanda.cantidadMeta}
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => {
                  setSelectedBandaId(detailBanda.id);
                  setDetailBanda(null);
                  setActiveModule('estudiantes');
                }}
                className="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 font-bold text-xs"
              >
                Ver Estudiantes de esta Banda
              </button>
              <button
                onClick={() => setDetailBanda(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 font-semibold text-xs"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-rose-500/40 rounded-2xl max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-white">¿Confirmar eliminación de banda?</h3>
            <p className="text-xs text-slate-300 mt-2">
              Esta acción eliminará el registro de la banda seleccionada. Se recomienda generar un respaldo antes de continuar.
            </p>
            <div className="flex justify-end gap-3 mt-5">
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  deleteBanda(confirmDeleteId);
                  setConfirmDeleteId(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-500 text-white text-xs font-bold"
              >
                Sí, Eliminar Banda
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
