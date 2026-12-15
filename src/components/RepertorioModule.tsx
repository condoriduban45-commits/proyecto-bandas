import React, { useEffect, useMemo, useState } from 'react';
import {
  ListMusic,
  Plus,
  Play,
  Square,
  Compass,
  Trophy,
  Mic2,
  Edit3,
  Trash2,
  Clock,
  FileMusic,
  Headphones,
  Flag,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { RepertorioMusical } from '../types';
import { audioEngine } from '../utils/audioEngine';
import { PaginationControls } from './PaginationControls';
export const RepertorioModule: React.FC = () => {
  const {
    db,
    selectedBandaId,
    saveRepertorio,
    deleteRepertorio,
    setActiveModule,
  } = useApp();
  const [playingRepId, setPlayingRepId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 10;
  const [showModal, setShowModal] = useState(false);
  const [solosText, setSolosText] = useState('');
  const [form, setForm] = useState<Omit<RepertorioMusical, 'id'> & { id?: string }>({
    bandaId: db.bandas[0]?.id || 'banda-1',
    titulo: '',
    compositor: '',
    tonalidad: 'Si bemol Mayor (B♭)',
    bpm: 128,
    compas: '4/4',
    duracion: '02:50',
    partituraId: db.archivosMusicales[1]?.id || '',
    audioId: db.archivosMusicales[0]?.id || '',
    coreografiaId: db.coreografias[0]?.id || '',
    eventoAsignadoId: db.eventos[0]?.id || '',
    solosYSecciones: [],
    observaciones: '',
  });
  const filteredRepertorio = useMemo(() => {
    return db.repertorios.filter(
      (r) => selectedBandaId === 'todas' || r.bandaId === selectedBandaId
    );
  }, [db.repertorios, selectedBandaId]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedBandaId]);

  const paginatedRepertorio = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredRepertorio.slice(start, start + PAGE_SIZE);
  }, [filteredRepertorio, currentPage]);
  const handleTogglePlay = (rep: RepertorioMusical) => {
    if (playingRepId === rep.id) {
      audioEngine.stop();
      setPlayingRepId(null);
      return;
    }
    const audioFile = db.archivosMusicales.find((a) => a.id === rep.audioId);
    setPlayingRepId(rep.id);
    audioEngine.startPresetArrangement(
      audioFile?.synthPreset || 'imperial_fanfare',
      rep.bpm,
      undefined,
      () => setPlayingRepId(null)
    );
  };
  const openCreateModal = () => {
    setForm({
      bandaId: selectedBandaId === 'todas' ? db.bandas[0]?.id || 'banda-1' : selectedBandaId,
      titulo: '',
      compositor: 'Mtro. Alejandro Valdivia',
      tonalidad: 'Si bemol Mayor (B♭)',
      bpm: 128,
      compas: '4/4',
      duracion: '02:45',
      partituraId: db.archivosMusicales[1]?.id || '',
      audioId: db.archivosMusicales[0]?.id || '',
      coreografiaId: db.coreografias[0]?.id || '',
      eventoAsignadoId: db.eventos[0]?.id || '',
      solosYSecciones: [],
      observaciones: '',
    });
    setSolosText(
      'Compases 1-16 | Viento Metal | Tutti Metales | Apertura fortissimo\nCompases 17-32 | 1ra Trompeta | Mateo Quispe (T-01) | Solo expresivo al centro'
    );
    setShowModal(true);
  };
  const openEditModal = (rep: RepertorioMusical) => {
    setForm({ ...rep });
    setSolosText(
      rep.solosYSecciones
        .map((s) => `${s.compases} | ${s.seccionOInstrumento} | ${s.solista} | ${s.indicacion}`)
        .join('\n')
    );
    setShowModal(true);
  };
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.titulo.trim()) return;
    const parsedSolos = solosText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line, idx) => {
        const parts = line.split('|').map((p) => p.trim());
        return {
          id: `sol-${Date.now()}-${idx}`,
          compases: parts[0] || 'Compases 1-8',
          seccionOInstrumento: parts[1] || 'Sección Solista',
          solista: parts[2] || 'Solista Principal',
          indicacion: parts[3] || 'Destacar proyección',
        };
      });
    saveRepertorio({
      ...form,
      solosYSecciones: parsedSolos,
    });
    setShowModal(false);
  };
  return (
    <div className="space-y-4">
      {/* Compact Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0A1628] border border-slate-800 rounded-2xl px-5 py-4">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2.5">
            <ListMusic className="w-5 h-5 text-sky-400" />
            Planificación Musical ({filteredRepertorio.length})
          </h2>
        </div>
        <button
          onClick={openCreateModal}
          className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Agregar Obra al Repertorio
        </button>
      </div>
      {/* Repertoire Cards */}
      <div className="space-y-4">
        {paginatedRepertorio.map((rep) => {
          const partitura = db.archivosMusicales.find((a) => a.id === rep.partituraId);
          const audio = db.archivosMusicales.find((a) => a.id === rep.audioId);
          const coreo = db.coreografias.find((c) => c.id === rep.coreografiaId);
          const evento = db.eventos.find((e) => e.id === rep.eventoAsignadoId);
          const isPlayingThis = playingRepId === rep.id;
          return (
            <div
              key={rep.id}
              className="rounded-2xl bg-[#0A1628] border border-slate-800 hover:border-sky-500/40 p-4 sm:p-5 transition"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30">
                      Tonalidad: {rep.tonalidad}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      {rep.bpm} BPM ({rep.compas})
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-slate-800 text-slate-300 inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-sky-400" />
                      {rep.duracion}
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-white mt-2">{rep.titulo}</h3>
                  <p className="text-xs text-slate-400">
                    Compositor / Arreglista: <strong>{rep.compositor}</strong>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => handleTogglePlay(rep)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                      isPlayingThis
                        ? 'bg-rose-500 text-white'
                        : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                    }`}
                  >
                    {isPlayingThis ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-white" />
                        Detener Audio
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-slate-950" />
                        Escuchar Audio
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => setActiveModule('coreografias')}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-bold flex items-center gap-1.5"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    Abrir Coreografía
                  </button>
                  <button
                    onClick={() => openEditModal(rep)}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400"
                    title="Editar obra"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => deleteRepertorio(rep.id)}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-rose-400"
                    title="Eliminar obra"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {/* Linked Assets Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-3.5 text-xs">
                <div className="p-3 rounded-xl bg-[#060D1A] border border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Evento Asignado
                  </span>
                  <div className="font-bold text-amber-300 mt-0.5 flex items-center gap-1.5 truncate">
                    <Trophy className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{evento?.nombre || 'Repertorio General'}</span>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#060D1A] border border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Partitura y Audio Asociados
                  </span>
                  <div className="font-bold text-white mt-0.5 flex items-center gap-2 min-w-0">
                    <span className="inline-flex items-center gap-1 truncate">
                      <FileMusic className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <span className="truncate">{partitura?.nombre || 'Score General'}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 truncate text-slate-300">
                      <Headphones className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="truncate">{audio?.nombre || 'Audio Master'}</span>
                    </span>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#060D1A] border border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Coreografía Vinculada
                  </span>
                  <div className="font-bold text-sky-300 mt-0.5 flex items-center gap-1.5 truncate">
                    <Flag className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{coreo?.nombre || 'Sin coreografía'}</span>
                  </div>
                </div>
              </div>
              {/* Solos y Secciones Importantes */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-sky-400 mb-2 flex items-center gap-1.5">
                  <Mic2 className="w-3.5 h-3.5" />
                  Solos y Secciones Importantes ({rep.solosYSecciones.length})
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {rep.solosYSecciones.map((sol) => (
                    <div
                      key={sol.id}
                      className="p-3 rounded-xl bg-[#060D1A] border border-slate-800/90 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-sky-400">{sol.compases}</span>
                        <span className="text-[11px] font-bold text-emerald-300">
                          {sol.seccionOInstrumento}
                        </span>
                      </div>
                      <div className="font-bold text-white mt-1">Solista: {sol.solista}</div>
                      <p className="text-[11px] text-slate-400 mt-0.5">{sol.indicacion}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {filteredRepertorio.length > PAGE_SIZE && (
        <div className="rounded-2xl overflow-hidden border border-slate-800">
          <PaginationControls
            currentPage={currentPage}
            totalItems={filteredRepertorio.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
            itemLabel="obras"
          />
        </div>
      )}
      {/* Modal Crear / Editar Repertorio */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-slate-700 rounded-2xl max-w-2xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <h3 className="text-lg font-extrabold text-white">
                {form.id ? 'Editar Obra del Repertorio' : 'Registrar Nueva Obra Musical'}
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
                    Título de la Canción / Obra *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.titulo}
                    onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Compositor / Arreglista *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.compositor}
                    onChange={(e) => setForm({ ...form, compositor: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Tonalidad *</label>
                  <input
                    type="text"
                    required
                    value={form.tonalidad}
                    onChange={(e) => setForm({ ...form, tonalidad: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Tempo BPM *</label>
                  <input
                    type="number"
                    min={40}
                    max={220}
                    value={form.bpm}
                    onChange={(e) => setForm({ ...form, bpm: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Compás</label>
                  <input
                    type="text"
                    value={form.compas}
                    onChange={(e) => setForm({ ...form, compas: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Duración</label>
                  <input
                    type="text"
                    value={form.duracion}
                    onChange={(e) => setForm({ ...form, duracion: e.target.value })}
                    placeholder="03:10"
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Asociar Partitura de la Biblioteca
                  </label>
                  <select
                    value={form.partituraId}
                    onChange={(e) => setForm({ ...form, partituraId: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  >
                    {db.archivosMusicales.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.nombre} ({a.categoria})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Asociar Audio / Pista de la Biblioteca
                  </label>
                  <select
                    value={form.audioId}
                    onChange={(e) => setForm({ ...form, audioId: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  >
                    {db.archivosMusicales.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.nombre} ({a.categoria})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Asignar a Presentación / Evento
                  </label>
                  <select
                    value={form.eventoAsignadoId}
                    onChange={(e) => setForm({ ...form, eventoAsignadoId: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  >
                    {db.eventos.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.nombre} ({ev.fecha})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Asociar Proyecto de Coreografía
                  </label>
                  <select
                    value={form.coreografiaId}
                    onChange={(e) => setForm({ ...form, coreografiaId: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  >
                    {db.coreografias.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Solos y Secciones Importantes (Formato: Compases | Sección | Solista | Indicación)
                </label>
                <textarea
                  rows={3}
                  value={solosText}
                  onChange={(e) => setSolosText(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white font-mono"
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
                  Guardar Obra
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
