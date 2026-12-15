import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Music2,
  Plus,
  Play,
  Square,
  FileText,
  Headphones,
  Film,
  Sparkles,
  Trash2,
  Upload,
  Search,
  Volume2,
  Eye,
  Printer,
  Clock,
  ChevronDown,
  ChevronUp,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { mediaApi } from '../services/api';
import { ArchivoMusical, CategoriaArchivoMusical } from '../types';
import { audioEngine } from '../utils/audioEngine';
import { exportPrintablePDFReport } from '../utils/exportHelpers';
import { PaginationControls } from './PaginationControls';
const CATEGORIAS: CategoriaArchivoMusical[] = [
  'MP3',
  'Audio de Referencia',
  'Pista Musical',
  'Partitura PDF',
  'Archivo MIDI',
  'Arreglo Musical',
  'Video de Referencia',
];
export const BibliotecaMusicalModule: React.FC = () => {
  const {
    db,
    backendMode,
    selectedBandaId,
    currentPermissions,
    saveArchivoMusical,
    deleteArchivoMusical,
    notify,
  } = useApp();
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState<string>('todas');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 10;
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [beatStep, setBeatStep] = useState(0);
  const [activeScore, setActiveScore] = useState<ArchivoMusical | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const htmlAudioRef = useRef<HTMLAudioElement | null>(null);
  const [form, setForm] = useState<Omit<ArchivoMusical, 'id'> & { id?: string }>({
    bandaId: selectedBandaId === 'todas' ? db.bandas[0]?.id || 'banda-1' : selectedBandaId,
    nombre: '',
    categoria: 'MP3',
    descripcion: '',
    duracion: '02:30',
    tonalidad: 'Si bemol Mayor (B♭)',
    bpm: 124,
    compas: '4/4',
    fechaSubida: new Date().toISOString().slice(0, 10),
    instrumentoDestino: 'Score General',
    arreglista: 'Mtro. Alejandro Valdivia',
    synthPreset: 'imperial_fanfare',
    audioDataUrl: '',
  });
  const filteredArchivos = useMemo(() => {
    return db.archivosMusicales.filter((a) => {
      if (selectedBandaId !== 'todas' && a.bandaId !== selectedBandaId) return false;
      if (filterCat !== 'todas' && a.categoria !== filterCat) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          a.nombre.toLowerCase().includes(q) ||
          a.descripcion.toLowerCase().includes(q) ||
          a.tonalidad.toLowerCase().includes(q) ||
          a.categoria.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [db.archivosMusicales, selectedBandaId, filterCat, search]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedBandaId, filterCat, search]);

  const paginatedArchivos = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredArchivos.slice(start, start + PAGE_SIZE);
  }, [filteredArchivos, currentPage]);

  const toggleDetails = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };
  const handleTogglePlay = (arc: ArchivoMusical) => {
    if (playingId === arc.id) {
      audioEngine.stop();
      if (htmlAudioRef.current) {
        htmlAudioRef.current.pause();
        htmlAudioRef.current.currentTime = 0;
      }
      setPlayingId(null);
      return;
    }
    audioEngine.stop();
    if (htmlAudioRef.current) {
      htmlAudioRef.current.pause();
    }
    setPlayingId(arc.id);
    setBeatStep(0);
    if (arc.audioDataUrl) {
      const audio = new Audio(arc.audioDataUrl);
      htmlAudioRef.current = audio;
      audio.onended = () => setPlayingId(null);
      audio.play().catch(() => {
        notify('Reproduciendo con sintetizador de respaldo', 'info');
      });
      return;
    }
    audioEngine.startPresetArrangement(
      arc.synthPreset || 'imperial_fanfare',
      arc.bpm || 120,
      (step) => setBeatStep(step),
      () => setPlayingId(null)
    );
  };
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (backendMode === 'neon') {
      try {
        const res = await mediaApi.upload(
          file,
          file.type.startsWith('audio/') ? 'audio_biblioteca' : 'partitura_pdf'
        );
        if (file.type.startsWith('audio/')) {
          setForm((prev) => ({
            ...prev,
            nombre: prev.nombre || file.name.replace(/\.[^.]+$/, ''),
            audioDataUrl: res.data.url,
          }));
        } else {
          setForm((prev) => ({
            ...prev,
            nombre: prev.nombre || file.name.replace(/\.[^.]+$/, ''),
            pdfDataUrl: res.data.url,
          }));
        }
        notify(`Archivo "${file.name}" subido al servidor listo para guardar.`, 'info');
        return;
      } catch {
        // Fallback to DataURL
      }
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        if (file.type.startsWith('audio/')) {
          setForm((prev) => ({
            ...prev,
            nombre: prev.nombre || file.name.replace(/\.[^.]+$/, ''),
            audioDataUrl: reader.result as string,
          }));
          notify(`Archivo de audio "${file.name}" cargado listo para guardar.`, 'info');
        } else {
          setForm((prev) => ({
            ...prev,
            nombre: prev.nombre || file.name.replace(/\.[^.]+$/, ''),
            pdfDataUrl: reader.result as string,
          }));
          notify(`Documento "${file.name}" cargado listo para guardar.`, 'info');
        }
      }
    };
    reader.readAsDataURL(file);
  };
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nombre.trim()) return;
    saveArchivoMusical(form);
    setShowUploadModal(false);
  };
  const printScore = (score: ArchivoMusical) => {
    exportPrintablePDFReport({
      title: `Partitura Musical — ${score.nombre}`,
      subtitle: `Tonalidad: ${score.tonalidad} • Tempo: ${score.bpm} BPM • Compás: ${score.compas} • Arreglista: ${score.arreglista || 'MBM'}`,
      headers: ['Compás', 'Tiempo', 'Nota Musical', 'Figura / Duración', 'Dinámica'],
      rows: (
        score.notasPartitura || [
          { compas: 1, tiempo: 1, nota: 'Bb4', duracion: 'negra', dinamica: 'ff' },
          { compas: 1, tiempo: 2, nota: 'D5', duracion: 'negra', dinamica: 'f' },
          { compas: 1, tiempo: 3, nota: 'F5', duracion: 'blanca', dinamica: 'ff' },
          { compas: 2, tiempo: 1, nota: 'Eb5', duracion: 'negra', dinamica: 'mf' },
          { compas: 2, tiempo: 2, nota: 'C5', duracion: 'negra', dinamica: 'mf' },
          { compas: 2, tiempo: 3, nota: 'Bb4', duracion: 'blanca', dinamica: 'fff' },
        ]
      ).map((n) => [n.compas, n.tiempo, n.nota, n.duracion, n.dinamica || 'f']),
    });
  };
  return (
    <div className="space-y-4">
      {/* Compact Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0A1628] border border-slate-800 rounded-2xl px-5 py-4">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2.5">
            <Music2 className="w-5 h-5 text-sky-400" />
            Biblioteca Musical ({filteredArchivos.length})
          </h2>
        </div>
        {currentPermissions.subirBiblioteca && (
          <button
            onClick={() => setShowUploadModal(true)}
            className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Subir Archivo / Partitura
          </button>
        )}
      </div>
      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setFilterCat('todas')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${
            filterCat === 'todas'
              ? 'bg-sky-500 text-slate-950 border-sky-400'
              : 'bg-[#0A1628] text-slate-300 border-slate-800 hover:border-slate-700'
          }`}
        >
          Todos ({db.archivosMusicales.length})
        </button>
        {CATEGORIAS.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilterCat(cat)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${
              filterCat === cat
                ? 'bg-sky-500 text-slate-950 border-sky-400'
                : 'bg-[#0A1628] text-slate-300 border-slate-800 hover:border-slate-700'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>
      {/* Search */}
      <div className="bg-[#0A1628] border border-slate-800 rounded-2xl p-3.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por título, categoría, tonalidad o arreglista..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-xs text-white focus:border-sky-400 focus:outline-none"
          />
        </div>
      </div>
      {/* Active Audio Synthesizer / Player Bar */}
      {playingId && (
        <div className="rounded-2xl bg-gradient-to-r from-sky-950 via-[#0F2442] to-sky-950 border border-sky-400/50 p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-sky-500 text-slate-950 flex items-center justify-center animate-pulse">
              <Volume2 className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                Reproduciendo en Vivo • Sintetizador Polifónico de Banda
              </div>
              <div className="text-sm font-extrabold text-white">
                {db.archivosMusicales.find((a) => a.id === playingId)?.nombre}
              </div>
            </div>
          </div>
          {/* Animated Equalizer Bars */}
          <div className="flex items-end gap-1 h-8">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((bar) => {
              const h = 25 + ((beatStep * bar * 17) % 75);
              return (
                <div
                  key={bar}
                  className="w-1.5 rounded-full bg-sky-400 transition-all duration-150"
                  style={{ height: `${h}%` }}
                />
              );
            })}
          </div>
          <button
            onClick={() => {
              audioEngine.stop();
              setPlayingId(null);
            }}
            className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Square className="w-3.5 h-3.5 fill-white" />
            Detener Audio
          </button>
        </div>
      )}
      {/* Library Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {paginatedArchivos.map((arc) => {
          const isPlayingThis = playingId === arc.id;
          const isExpanded = Boolean(expandedIds[arc.id]);
          const banda = db.bandas.find((b) => b.id === arc.bandaId);
          return (
            <div
              key={arc.id}
              className={`rounded-2xl bg-[#0A1628] border p-4 flex flex-col justify-between transition ${
                isPlayingThis
                  ? 'border-sky-400 shadow-lg shadow-sky-500/15'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30">
                    {arc.categoria}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400 inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-sky-400" />
                    {arc.duracion || 'N/A'} • {arc.bpm} BPM
                  </span>
                </div>
                <h3 className="text-sm font-extrabold text-white mt-2.5 leading-snug">
                  {arc.nombre}
                </h3>
                <div className="mt-3 p-3 rounded-xl bg-[#060D1A] border border-slate-800/80 text-xs text-slate-300 space-y-1">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Tonalidad:</span>
                    <span className="font-semibold text-sky-300 text-right">{arc.tonalidad}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Compás / Tempo:</span>
                    <span className="font-mono">{arc.compas} • {arc.bpm} BPM</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Banda:</span>
                    <span className="truncate max-w-[180px] text-right">{banda?.nombre}</span>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-2.5 p-3 rounded-xl bg-[#071120] border border-sky-500/30 text-xs space-y-1.5">
                    <p className="text-slate-300 leading-relaxed">
                      {arc.descripcion || 'Sin descripción adicional.'}
                    </p>
                    <div className="flex justify-between text-[11px] text-slate-400 pt-1.5 border-t border-slate-800">
                      <span>Fecha de subida:</span>
                      <span className="font-mono text-slate-200">{arc.fechaSubida}</span>
                    </div>
                    {arc.arreglista && (
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>Arreglista:</span>
                        <span className="text-slate-200 truncate max-w-[170px]">{arc.arreglista}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-3 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => handleTogglePlay(arc)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                      isPlayingThis
                        ? 'bg-rose-500 text-white'
                        : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                    }`}
                  >
                    {isPlayingThis ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-white" />
                        Pausar
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-slate-950" />
                        Escuchar
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => setActiveScore(arc)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5 text-sky-400" />
                    Partitura
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleDetails(arc.id)}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-sky-300 border border-slate-700 text-xs font-semibold flex items-center gap-1"
                  >
                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    {isExpanded ? 'Menos detalles' : 'Más detalles'}
                  </button>
                </div>
                {currentPermissions.subirBiblioteca && (
                  <button
                    onClick={() => deleteArchivoMusical(arc.id)}
                    className="p-1.5 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-rose-400"
                    title="Eliminar archivo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {filteredArchivos.length > PAGE_SIZE && (
        <div className="rounded-2xl overflow-hidden border border-slate-800">
          <PaginationControls
            currentPage={currentPage}
            totalItems={filteredArchivos.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
            itemLabel="archivos"
          />
        </div>
      )}
      {/* Interactive Sheet Music (Partitura SVG) Modal */}
      {activeScore && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-sky-500/40 rounded-2xl max-w-4xl w-full p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4 mb-5">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-sky-400">
                  Visualizador Interactivo de Partituras • {activeScore.categoria}
                </span>
                <h3 className="text-xl font-extrabold text-white mt-0.5">
                  {activeScore.nombre}
                </h3>
                <p className="text-xs text-slate-400">
                  Tonalidad: {activeScore.tonalidad} | Compás: {activeScore.compas} | Tempo: ♩ = {activeScore.bpm} BPM | Instrumento:
{activeScore.instrumentoDestino || 'Score General'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleTogglePlay(activeScore)}
                  className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5 fill-slate-950" />
                  {playingId === activeScore.id ? 'Detener Audio' : 'Tocar Partitura'}
                </button>
                <button
                  onClick={() => printScore(activeScore)}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5 text-sky-400" />
                  Imprimir / PDF
                </button>
                <button
                  onClick={() => setActiveScore(null)}
                  className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            {/* White Musical Staff Paper Sheet */}
            <div className="rounded-xl bg-[#FDFBF7] text-slate-900 p-6 shadow-inner border-2 border-slate-300">
              <div className="text-center border-b border-slate-300 pb-4 mb-6">
                <div className="text-[11px] uppercase tracking-widest text-slate-500 font-bold">
                  EDICIÓN OFICIAL DE MARCHA • {db.bandas.find((b) => b.id === activeScore.bandaId)?.nombre}
                </div>
                <h4 className="text-2xl font-serif font-bold text-slate-900 mt-1">
                  {activeScore.nombre}
                </h4>
                <div className="flex justify-between text-xs text-slate-600 mt-3 font-medium">
                  <span>Tempo Marcial (♩ = {activeScore.bpm}) — {activeScore.tonalidad}</span>
                  <span>Arr. {activeScore.arreglista || 'Mtro. Alejandro Valdivia'}</span>
                </div>
              </div>
              {/* Interactive SVG Staff */}
              <p className="text-xs text-sky-700 font-semibold mb-2">
                🎧 Haz clic sobre cualquier nota del pentagrama para escuchar su afinación real en vientos metales:
              </p>
              <svg viewBox="0 0 860 220" className="w-full h-auto select-none">
                {/* 5 Staff Lines */}
                {[60, 78, 96, 114, 132].map((y, idx) => (
                  <line
                    key={idx}
                    x1={30}
                    y1={y}
                    x2={830}
                    y2={y}
                    stroke="#334155"
                    strokeWidth={1.6}
                  />
                ))}
                {/* Bar lines */}
                {[30, 230, 430, 630, 825, 830].map((x, idx) => (
                  <line
                    key={idx}
                    x1={x}
                    y1={60}
                    x2={x}
                    y2={132}
                    stroke="#0f172a"
                    strokeWidth={idx === 5 ? 4 : 2}
                  />
                ))}
                {/* Treble Clef & Time Signature */}
                <text x={42} y={118} fontSize="66" fontFamily="serif" fill="#0f172a">
                  🎵
                </text>
                <text x={88} y={88} fontSize="24" fontWeight="bold" fontFamily="serif" fill="#0f172a">
                  {activeScore.compas.split('/')[0] || '4'}
                </text>
                <text x={88} y={120} fontSize="24" fontWeight="bold" fontFamily="serif" fill="#0f172a">
                  {activeScore.compas.split('/')[1] || '4'}
                </text>
                {/* Render Interactive Notes */}
                {[
                  { x: 130, y: 96, note: 'Bb4', label: 'B♭4', dyn: 'ff' },
                  { x: 180, y: 78, note: 'D5', label: 'D5', dyn: '' },
                  { x: 260, y: 60, note: 'F5', label: 'F5', dyn: 'sfz' },
                  { x: 320, y: 69, note: 'Eb5', label: 'E♭5', dyn: '' },
                  { x: 380, y: 78, note: 'D5', label: 'D5', dyn: '' },
                  { x: 465, y: 87, note: 'C5', label: 'C5', dyn: 'mf' },
                  { x: 525, y: 78, note: 'D5', label: 'D5', dyn: '' },
                  { x: 585, y: 60, note: 'F5', label: 'F5', dyn: 'f' },
                  { x: 675, y: 69, note: 'Eb5', label: 'E♭5', dyn: '' },
                  { x: 755, y: 60, note: 'Bb5', label: 'B♭5 (8va)', dyn: 'fff' },
                ].map((n, i) => (
                  <g
                    key={i}
                    onClick={() => audioEngine.playSingleNote(n.note)}
                    className="cursor-pointer group"
                  >
                    {/* Stem */}
                    <line
                      x1={n.x + 8}
                      y1={n.y}
                      x2={n.x + 8}
                      y2={n.y - 42}
                      stroke="#0f172a"
                      strokeWidth={2.2}
                    />
                    {/* Notehead */}
                    <ellipse
                      cx={n.x}
                      cy={n.y}
                      rx={10}
                      ry={7.5}
                      transform={`rotate(-18 ${n.x} ${n.y})`}
                      fill="#0284C7"
                      className="group-hover:fill-amber-500 transition"
                    />
                    <text
                      x={n.x}
                      y={162}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="bold"
                      fill="#334155"
                    >
                      {n.label}
                    </text>
                    {n.dyn && (
                      <text
                        x={n.x}
                        y={184}
                        textAnchor="middle"
                        fontSize="14"
                        fontStyle="italic"
                        fontWeight="bold"
                        fontFamily="serif"
                        fill="#b91c1c"
                      >
                        {n.dyn}
                      </text>
                    )}
                  </g>
                ))}
              </svg>
            </div>
          </div>
        </div>
      )}
      {/* Upload / Create Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-slate-700 rounded-2xl max-w-xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <h3 className="text-lg font-extrabold text-white">
                Subir Archivo Musical o Partitura
              </h3>
              <button
                onClick={() => setShowUploadModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Seleccionar Archivo Desde tu Equipo (MP3, WAV, PDF, MIDI)
                </label>
                <label className="flex items-center justify-center gap-2 p-4 rounded-xl bg-[#060D1A] border border-dashed border-sky-500/40 hover:border-sky-400 cursor-pointer text-slate-300">
                  <Upload className="w-5 h-5 text-sky-400" />
                  <span>Haz clic para adjuntar archivo multimedia o usa el sintetizador integrado</span>
                  <input type="file" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Nombre del Archivo / Obra *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.nombre}
                    onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                    placeholder="Ej. Marcha Naval en Si♭"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Categoría *</label>
                  <select
                    value={form.categoria}
                    onChange={(e) =>
                      setForm({ ...form, categoria: e.target.value as CategoriaArchivoMusical })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  >
                    {CATEGORIAS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Duración</label>
                  <input
                    type="text"
                    value={form.duracion}
                    onChange={(e) => setForm({ ...form, duracion: e.target.value })}
                    placeholder="02:45"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Tempo (BPM)</label>
                  <input
                    type="number"
                    min={40}
                    max={220}
                    value={form.bpm}
                    onChange={(e) => setForm({ ...form, bpm: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Tonalidad</label>
                  <input
                    type="text"
                    value={form.tonalidad}
                    onChange={(e) => setForm({ ...form, tonalidad: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Banda Relacionada</label>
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
                    Motor Sonoro de Referencia
                  </label>
                  <select
                    value={form.synthPreset}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        synthPreset: e.target.value as ArchivoMusical['synthPreset'],
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  >
                    <option value="imperial_fanfare">Fanfarria Imperial (Metales + Percusión)</option>
                    <option value="andean_march">Marcha Sinfónica Andina</option>
                    <option value="cadence_percussion">Cadencia de Batería (Drumline)</option>
                    <option value="lyrical_brass">Coral Lírico de Metales</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Descripción</label>
                <textarea
                  rows={2}
                  value={form.descripcion}
                  onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                  placeholder="Indicaciones de ensayo, dinámica o instrumentación..."
                  className="w-full px-3.5 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                />
              </div>
              <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold"
                >
                  Guardar en Biblioteca
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
