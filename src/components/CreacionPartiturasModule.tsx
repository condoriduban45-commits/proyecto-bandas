import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Music,
  Play,
  Pause,
  Square,
  RotateCcw,
  Save,
  Undo2,
  Redo2,
  Download,
  Upload,
  Printer,
  Plus,
  Trash2,
  Copy,
  ClipboardPaste,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Volume2,
  VolumeX,
  Layers,
  FileText,
  FolderOpen,
  Search,
  Sparkles,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Eye,
  Edit3,
  X,
  Keyboard,
  Maximize2,
  PanelLeftClose,
  PanelLeftOpen,
  CornerDownLeft,
  Music4,
  Gauge,
  HelpingHand,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import {
  AlteracionNota,
  ArticulacionMusical,
  BarraCompasTipo,
  calculateEventDurationBeats,
  CATALOGO_INSTRUMENTOS_BANDA,
  ClaveMusical,
  ComposicionMusical,
  DinamicaMusical,
  DURACION_EN_NEGRAS,
  DURACION_LABELS,
  exportCompositionToMidiBlob,
  exportCompositionToMusicXML,
  FiguraDuracion,
  FIGURAS_ORDENADAS,
  findOverlaps,
  formatBeatsLabel,
  getBeatsPerMeasure,
  getMeasureCapacityBeats,
  getUsedBeats,
  largestFigureFitting,
  TimbreInstrumento,
  getStaffStepForMidi,
  InstrumentoCatalogo,
  midiToPitchInfo,
  NavegacionMarcador,
  NotaEventoPartitura,
  parseMusicXMLToComposition,
  PentagramaInstrumento,
  staffStepToConcertMidi,
  TONALIDADES_QUINTAS,
  transposeKeySignatureFifths,
} from '../utils/musicTheoryEngine';
import { scoreAudioPlayer } from '../utils/scoreAudioPlayer';
import { INITIAL_COMPOSICIONES } from '../data/initialCompositions';
const FIGURAS_ORDEN: FiguraDuracion[] = [
  'redonda',
  'blanca',
  'negra',
  'corchea',
  'semicorchea',
  'fusa',
  'semifusa',
];
const DINAMICAS_ORDEN: DinamicaMusical[] = ['pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff', 'sfz'];
// =============================================================================
// ENTRADA POR TECLADO (configurable) y MAPEO DE ATAJOS
// =============================================================================
export type AccionTeclado =
  | 'do'
  | 're'
  | 'mi'
  | 'fa'
  | 'sol'
  | 'la'
  | 'si'
  | 'sostenido'
  | 'bemol'
  | 'becuadro'
  | 'octavaArriba'
  | 'octavaAbajo'
  | 'figura1'
  | 'figura2'
  | 'figura3'
  | 'figura4'
  | 'figura5'
  | 'figura6'
  | 'figura7'
  | 'puntillo'
  | 'ligadura'
  | 'tresillo'
  | 'silencio'
  | 'borrar'
  | 'compasAnterior'
  | 'compasSiguiente';

export const TECLADO_POR_DEFECTO: Record<AccionTeclado, string> = {
  do: 'a',
  re: 's',
  mi: 'd',
  fa: 'f',
  sol: 'g',
  la: 'h',
  si: 'j',
  sostenido: 'q',
  bemol: 'w',
  becuadro: 'e',
  octavaArriba: 'ArrowUp',
  octavaAbajo: 'ArrowDown',
  figura1: '1',
  figura2: '2',
  figura3: '3',
  figura4: '4',
  figura5: '5',
  figura6: '6',
  figura7: '7',
  puntillo: '.',
  ligadura: 'l',
  tresillo: 't',
  silencio: 'r',
  borrar: 'Delete',
  compasAnterior: 'PageUp',
  compasSiguiente: 'PageDown',
};

const ETIQUETAS_TECLADO: Record<AccionTeclado, string> = {
  do: 'Escribir Do',
  re: 'Escribir Re',
  mi: 'Escribir Mi',
  fa: 'Escribir Fa',
  sol: 'Escribir Sol',
  la: 'Escribir La',
  si: 'Escribir Si',
  sostenido: 'Alteración ♯',
  bemol: 'Alteración ♭',
  becuadro: 'Becuadro ♮',
  octavaArriba: 'Subir octava',
  octavaAbajo: 'Bajar octava',
  figura1: 'Figura: Redonda',
  figura2: 'Figura: Blanca',
  figura3: 'Figura: Negra',
  figura4: 'Figura: Corchea',
  figura5: 'Figura: Semicorchea',
  figura6: 'Figura: Fusa',
  figura7: 'Figura: Semifusa',
  puntillo: 'Puntillo',
  ligadura: 'Ligadura',
  tresillo: 'Tresillo',
  silencio: 'Insertar silencio',
  borrar: 'Borrar nota seleccionada',
  compasAnterior: 'Compás anterior',
  compasSiguiente: 'Compás siguiente',
};

const KEYMAP_STORAGE = 'marchcore.teclado.partituras.v1';

const cargarMapaTeclado = (): Record<AccionTeclado, string> => {
  try {
    const raw = window.localStorage.getItem(KEYMAP_STORAGE);
    if (!raw) return { ...TECLADO_POR_DEFECTO };
    const parsed = JSON.parse(raw) as Partial<Record<AccionTeclado, string>>;
    return { ...TECLADO_POR_DEFECTO, ...parsed };
  } catch {
    return { ...TECLADO_POR_DEFECTO };
  }
};

const guardarMapaTeclado = (map: Record<AccionTeclado, string>) => {
  try {
    window.localStorage.setItem(KEYMAP_STORAGE, JSON.stringify(map));
  } catch {
    /* almacenamiento no disponible */
  }
};

const ESCALA_SEMITONOS = [0, 2, 4, 5, 7, 9, 11];

const ARTICULACIONES_ORDEN: Array<{ id: ArticulacionMusical; label: string; sym: string }> = [
  { id: 'ninguna', label: 'Normal', sym: '—' },
  { id: 'staccato', label: 'Staccato', sym: '•' },
  { id: 'acento', label: 'Acento', sym: '>' },
  { id: 'marcato', label: 'Marcato', sym: '^' },
  { id: 'tenuto', label: 'Tenuto', sym: '—' },
  { id: 'calderon', label: 'Calderón', sym: '𝄐' },
];
export const CreacionPartiturasModule: React.FC = () => {
  const {
    db,
    currentPermissions,
    saveComposicion,
    duplicateComposicion,
    deleteComposicion,
    notify,
  } = useApp();
  const composicionesList = useMemo(() => {
    return db.composiciones && db.composiciones.length > 0
      ? db.composiciones
      : INITIAL_COMPOSICIONES;
  }, [db.composiciones]);
  const [activeCompId, setActiveCompId] = useState<string>(
    composicionesList[0]?.id || 'comp-01'
  );
  const [workingComp, setWorkingComp] = useState<ComposicionMusical>(() =>
    JSON.parse(JSON.stringify(composicionesList[0] || INITIAL_COMPOSICIONES[0]))
  );
  // Undo / Redo stacks
  const [undoStack, setUndoStack] = useState<ComposicionMusical[]>([]);
  const [redoStack, setRedoStack] = useState<ComposicionMusical[]>([]);
  // Active Sidebar Tab
  const [sideTab, setSideTab] = useState<'notacion' | 'instrumentos' | 'edicion' | 'biblioteca'>('notacion');
  // View Modes (Section 3 & Section 4)
  const [isTransposedView, setIsTransposedView] = useState<boolean>(true); // True = Partitura Transpuesta, False = Tono de Concierto
  const [scoreViewMode, setScoreViewMode] = useState<'general' | 'particella'>('general');
  const [selectedParticellaStaffId, setSelectedParticellaStaffId] = useState<string>(
    workingComp.pentagramas[0]?.id || ''
  );
  const [staffSpacing, setStaffSpacing] = useState<number>(138); // Vertical spacing between staves in SVG
  // Tool Palette State (Section 2)
  const [inputMode, setInputMode] = useState<'nota' | 'silencio' | 'seleccionar'>('nota');
  const [activeFigura, setActiveFigura] = useState<FiguraDuracion>('negra');
  const [activeAlteracion, setActiveAlteracion] = useState<AlteracionNota>('ninguna');
  const [activePuntillo, setActivePuntillo] = useState<boolean>(false);
  const [activeLigadura, setActiveLigadura] = useState<boolean>(false);
  const [activeTresillo, setActiveTresillo] = useState<boolean>(false);
  const [activeDinamica, setActiveDinamica] = useState<DinamicaMusical | ''>('');
  const [activeArticulacion, setActiveArticulacion] = useState<ArticulacionMusical>('ninguna');
  // Selection State (Section 6)
  const [selectedMeasureNum, setSelectedMeasureNum] = useState<number>(1);
  const [selectedMeasureRangeEnd, setSelectedMeasureRangeEnd] = useState<number>(1);
  const [selectedStaffId, setSelectedStaffId] = useState<string>(    workingComp.pentagramas[0]?.id || ''
  );
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [clipboardMeasures, setClipboardMeasures] = useState<{
    sourceStaffId: string;
    measures: Array<NotaEventoPartitura[]>;
  } | null>(null);
  // Hover indicator on staff
  const [hoverInfo, setHoverInfo] = useState<{
    staffId: string;
    measureNum: number;
    staffStep: number;
    beat: number;
  } | null>(null);
  // Playback State (Section 5)
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [playbackMode, setPlaybackMode] = useState<'todos' | 'instrumento_activo'>('todos');
  const [masterVol, setMasterVol] = useState<number>(85);
  const [playingMeasureNum, setPlayingMeasureNum] = useState<number>(1);
  const [playingBeatInMeasure, setPlayingBeatInMeasure] = useState<number>(0);
  // Library & Modals State (Section 7 & Section 8)
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterFolder, setFilterFolder] = useState<string>('todas');
  const [showNewCompModal, setShowNewCompModal] = useState<boolean>(false);
  const [showCustomInstModal, setShowCustomInstModal] = useState<boolean>(false);
  const [confirmDeleteCompId, setConfirmDeleteCompId] = useState<string | null>(null);
  const [importErrorMsg, setImportErrorMsg] = useState<string | null>(null);
  // New composition form
  const [newCompForm, setNewCompForm] = useState({
    titulo: '',
    subtitulo: '',
    compositor: 'Mtro. Alejandro Valdivia',
    arreglista: 'Prof. Valeria Montenegro',
    descripcion: '',
    observaciones: '',
    bandaId: db.bandas[0]?.id || 'banda-1',
    genero: 'Fanfarria de Apertura' as ComposicionMusical['genero'],
    dificultad: 'Grado 3 (Intermedio)' as ComposicionMusical['dificultad'],
    carpeta: 'Repertorio Oficial Campeonato 2026',
    tonalidadConcierto: -2,
    indicacionCompas: '4/4',
    bpm: 120,
    numCompases: 4,
  });
  // Custom instrument form
  const [customInstForm, setCustomInstForm] = useState({
    nombre: 'Corneta de Orden en Mi♭',
    abreviatura: 'Crn.',
    clave: 'sol' as ClaveMusical,
    semitonosTransposicion: 9,
    esPercusion: false,
  });
  // --- Duración, capacidad de compás, teclado, MIDI y pantalla completa ---
  const [busquedaInstrumento, setBusquedaInstrumento] = useState<string>('');
  const [familiaInstrumento, setFamiliaInstrumento] = useState<string>('todas');
  const [autoAjustarFigura, setAutoAjustarFigura] = useState<boolean>(true);
  const [ajustarCompasAlCambiar, setAjustarCompasAlCambiar] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showToolsPanel, setShowToolsPanel] = useState<boolean>(true);
  const [showKeyboardModal, setShowKeyboardModal] = useState<boolean>(false);
  const [showKeymapModal, setShowKeymapModal] = useState<boolean>(false);
  const [keyboardMap, setKeyboardMap] = useState<Record<AccionTeclado, string>>(() =>
    cargarMapaTeclado()
  );
  const [octavaTeclado, setOctavaTeclado] = useState<number>(4);
  const [alteracionTeclado, setAlteracionTeclado] = useState<AlteracionNota>('ninguna');
  const [rebindAction, setRebindAction] = useState<AccionTeclado | null>(null);
  const [midiStatus, setMidiStatus] = useState<string>('sin dispositivo MIDI');
  const scoreSvgRef = useRef<SVGSVGElement | null>(null);
  // Stop audio on unmount
  useEffect(() => {
    return () => {
      scoreAudioPlayer.stop();
    };
  }, []);
  // Push state to undo stack and trigger auto-save
  const commitCompositionChange = (nextComp: ComposicionMusical) => {
    setUndoStack((prev) => [...prev.slice(-24), JSON.parse(JSON.stringify(workingComp))]);
    setRedoStack([]);
    setWorkingComp(nextComp);
    saveComposicion(nextComp, true); // Auto-save silently to persistent DB
  };
  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, JSON.parse(JSON.stringify(workingComp))]);
    setUndoStack((u) => u.slice(0, -1));
    setWorkingComp(prev);
    saveComposicion(prev, true);
    notify('Cambio deshecho (Undo)', 'info');
  };
  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, JSON.parse(JSON.stringify(workingComp))]);
    setRedoStack((r) => r.slice(0, -1));
    setWorkingComp(next);
    saveComposicion(next, true);
    notify('Cambio rehecho (Redo)', 'info');
  };
  // ===========================================================================
  // ATAJOS DE TECLADO DEL EDITOR (totalmente configurables por el usuario)
  // ===========================================================================
  useEffect(() => {
    const grados: Partial<Record<AccionTeclado, number>> = {
      do: 0,
      re: 1,
      mi: 2,
      fa: 3,
      sol: 4,
      la: 5,
      si: 6,
    };
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      if (rebindAction) return; // el modal de reasignación captura las teclas
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      const accion = (Object.keys(keyboardMap) as AccionTeclado[]).find(
        (a) => keyboardMap[a] === e.key
      );
      if (!accion) return;
      if (grados[accion] !== undefined) {
        e.preventDefault();
        insertarNotaPorTeclado(grados[accion] as number);
        return;
      }
      switch (accion) {
        case 'octavaArriba':
          e.preventDefault();
          setOctavaTeclado((o) => Math.min(7, o + 1));
          break;
        case 'octavaAbajo':
          e.preventDefault();
          setOctavaTeclado((o) => Math.max(1, o - 1));
          break;
        case 'sostenido':
          e.preventDefault();
          setAlteracionTeclado((a) => (a === 'sostenido' ? 'ninguna' : 'sostenido'));
          break;
        case 'bemol':
          e.preventDefault();
          setAlteracionTeclado((a) => (a === 'bemol' ? 'ninguna' : 'bemol'));
          break;
        case 'becuadro':
          e.preventDefault();
          setAlteracionTeclado('ninguna');
          break;
        case 'figura1':
        case 'figura2':
        case 'figura3':
        case 'figura4':
        case 'figura5':
        case 'figura6':
        case 'figura7':
          e.preventDefault();
          aplicarFiguraPorIndice(Number(accion.replace('figura', '')) - 1);
          break;
        case 'puntillo':
          e.preventDefault();
          if (activeSelectedNoteObj) updateSelectedNote({ puntillo: !activeSelectedNoteObj.note.puntillo });
          else setActivePuntillo((p) => !p);
          break;
        case 'ligadura':
          e.preventDefault();
          if (activeSelectedNoteObj) updateSelectedNote({ ligadura: !activeSelectedNoteObj.note.ligadura });
          else setActiveLigadura((l) => !l);
          break;
        case 'tresillo':
          e.preventDefault();
          if (activeSelectedNoteObj) updateSelectedNote({ tresillo: !activeSelectedNoteObj.note.tresillo });
          else setActiveTresillo((t) => !t);
          break;
        case 'silencio':
          e.preventDefault();
          insertarSilencioPorTeclado();
          break;
        case 'borrar':
          e.preventDefault();
          if (activeSelectedNoteObj) deleteSelectedNote();
          break;
        case 'compasAnterior':
          e.preventDefault();
          setSelectedMeasureNum((m) => Math.max(1, m - 1));
          break;
        case 'compasSiguiente':
          e.preventDefault();
          setSelectedMeasureNum((m) => Math.min(workingComp.compases.length, m + 1));
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  // Captura de la nueva tecla cuando el usuario reasigna un atajo
  useEffect(() => {
    if (!rebindAction) return;
    const capture = (e: KeyboardEvent) => {
      e.preventDefault();
      if (e.key === 'Escape') {
        setRebindAction(null);
        return;
      }
      setKeyboardMap((prev) => {
        const next = { ...prev, [rebindAction]: e.key };
        guardarMapaTeclado(next);
        return next;
      });
      setRebindAction(null);
      notify(`Atajo reasignado a "${e.key}"`, 'exito');
    };
    window.addEventListener('keydown', capture, true);
    return () => window.removeEventListener('keydown', capture, true);
  }, [rebindAction, notify]);

  // ===========================================================================
  // ENTRADA POR TECLADO MIDI (Web MIDI API, si el navegador lo permite)
  // ===========================================================================
  useEffect(() => {
    interface MidiInputLike {
      onmidimessage: ((m: { data: Uint8Array }) => void) | null;
    }
    interface MidiAccessLike {
      inputs: { forEach: (cb: (i: MidiInputLike) => void) => void };
      onstatechange: (() => void) | null;
    }
    const nav = navigator as unknown as { requestMIDIAccess?: () => Promise<MidiAccessLike> };
    if (!nav.requestMIDIAccess) {
      setMidiStatus('sin soporte MIDI en este navegador');
      return;
    }
    let access: MidiAccessLike | null = null;
    let cancelled = false;
    nav
      .requestMIDIAccess()
      .then((a) => {
        if (cancelled) return;
        access = a;
        const attach = () => {
          let count = 0;
          a.inputs.forEach((input) => {
            count += 1;
            input.onmidimessage = (msg) => {
              const [status, note, velocity] = msg.data;
              if ((status & 0xf0) === 0x90 && velocity > 0) {
                insertarNotaPorTeclado(0, note);
              }
            };
          });
          setMidiStatus(count > 0 ? `${count} teclado(s) MIDI conectado(s)` : 'sin dispositivo MIDI');
        };
        attach();
        a.onstatechange = attach;
      })
      .catch(() => setMidiStatus('MIDI bloqueado por el navegador'));
    return () => {
      cancelled = true;
      try {
        access?.inputs.forEach((i) => {
          i.onmidimessage = null;
        });
      } catch {
        /* noop */
      }
    };
  });

  const handleSelectComposition = (id: string) => {
    scoreAudioPlayer.stop();
    setIsPlaying(false);
    setIsPaused(false);
    const found = composicionesList.find((c) => c.id === id);
    if (found) {
      const cloned: ComposicionMusical = JSON.parse(JSON.stringify(found));
      setActiveCompId(id);
      setWorkingComp(cloned);
      setSelectedParticellaStaffId(cloned.pentagramas[0]?.id || '');
      setSelectedStaffId(cloned.pentagramas[0]?.id || '');
      setSelectedMeasureNum(1);
      setSelectedMeasureRangeEnd(1);
      setSelectedNoteId(null);
      setUndoStack([]);
      setRedoStack([]);
    }
  };
  // Visible staves (Full Score vs Single Particella)
  const familiasCatalogo = useMemo(() => {
    const set = new Set<string>();
    CATALOGO_INSTRUMENTOS_BANDA.forEach((c) => set.add(c.familia));
    return Array.from(set);
  }, []);

  const catalogoFiltrado = useMemo(() => {
    const q = busquedaInstrumento.trim().toLowerCase();
    return CATALOGO_INSTRUMENTOS_BANDA.filter((c) => {
      const okFamilia = familiaInstrumento === 'todas' || c.familia === familiaInstrumento;
      if (!okFamilia) return false;
      if (!q) return true;
      return (
        c.nombre.toLowerCase().includes(q) ||
        c.familia.toLowerCase().includes(q) ||
        c.codigo.toLowerCase().includes(q) ||
        (c.tonalidadLabel || '').toLowerCase().includes(q)
      );
    });
  }, [busquedaInstrumento, familiaInstrumento]);

  const visibleStaves: PentagramaInstrumento[] = useMemo(() => {
    if (scoreViewMode === 'particella') {
      const found = workingComp.pentagramas.find((s) => s.id === selectedParticellaStaffId);
      return found ? [found] : workingComp.pentagramas.slice(0, 1);
    }
    return workingComp.pentagramas;
  }, [scoreViewMode, selectedParticellaStaffId, workingComp.pentagramas]);
  const activeSelectedNoteObj = useMemo(() => {
    if (!selectedNoteId) return null;
    for (const st of workingComp.pentagramas) {
      for (const mNumStr of Object.keys(st.notasPorCompas)) {
        const mNum = Number(mNumStr);
        const list = st.notasPorCompas[mNum] || [];
        const match = list.find((n) => n.id === selectedNoteId);
        if (match) {
          return { staff: st, measureNum: mNum, note: match };
        }
      }
    }
    return null;
  }, [selectedNoteId, workingComp]);
  // ===========================================================================
  // CLICK ON STAFF TO PLACE NOTE OR REST
  // ===========================================================================
  /**
   * Ventana libre (en negras) desde un pulso hasta el siguiente evento o el fin del compás.
   */
  const freeWindowBeats = (
    events: NotaEventoPartitura[],
    fromBeat: number,
    capacity: number
  ): number => {
    const nextStart = events
      .filter((n) => n.pulsoInicio > fromBeat + 0.001)
      .reduce((min, n) => Math.min(min, n.pulsoInicio), capacity);
    return Math.max(0, Math.min(capacity, nextStart) - fromBeat);
  };

  const duracionEnNegras = (f: FiguraDuracion, puntillo: boolean, tresillo: boolean): number =>
    Number(
      (
        (DURACION_EN_NEGRAS[f] || 1) * (puntillo ? 1.5 : 1) * (tresillo ? 2 / 3 : 1)
      ).toFixed(4)
    );

  /**
   * ===========================================================================
   * COLOCACIÓN DE UN EVENTO RESPETANDO LA CAPACIDAD DEL COMPÁS
   * ---------------------------------------------------------------------------
   * El compás sólo admite tantos pulsos como indique su indicación (4/4 → 4
   * negras, 3/4 → 3, 6/8 → 3 negras = 6 corcheas…). El primer compás puede ser
   * una anacrusa y por tanto tener menos capacidad. Si la figura activa no cabe
   * en el hueco disponible, se ajusta automáticamente a la mayor que quepa.
   * ===========================================================================
   */
  const placeEventInMeasure = (
    staff: PentagramaInstrumento,
    measureNum: number,
    opts: {
      midiConcierto: number;
      esSilencio: boolean;
      figurePreferida?: FiguraDuracion;
      beatPreferido?: number;
      puntillo?: boolean;
      ligadura?: boolean;
      tresillo?: boolean;
      dinamica?: DinamicaMusical | '';
      articulacion?: ArticulacionMusical;
      alteracion?: AlteracionNota;
      avisar?: boolean;
    }
  ): NotaEventoPartitura | null => {
    const capacity = getMeasureCapacityBeats(workingComp, measureNum);
    const existing = [...(staff.notasPorCompas[measureNum] || [])];
    const used = getUsedBeats(existing);
    const filled = used >= capacity - 0.001;
    const preferred =
      opts.beatPreferido !== undefined && opts.beatPreferido > 0.01 && !filled
        ? Number(opts.beatPreferido.toFixed(3))
        : Number(Math.min(used, capacity).toFixed(3));
    const replacing = existing.find((n) => Math.abs(n.pulsoInicio - preferred) < 0.08);
    if (!replacing && preferred >= capacity - 0.02) {
      if (opts.avisar !== false) {
        notify(
          `El compás #${measureNum} ya está completo (${formatBeatsLabel(capacity)} pulsos). Inserta otro compás o amplía la cifra.`,
          'alerta'
        );
      }
      return null;
    }
    const windowBeats = replacing
      ? calculateEventDurationBeats(replacing)
      : freeWindowBeats(existing, preferred, capacity);
    let duracion: FiguraDuracion = opts.figurePreferida || activeFigura;
    let puntillo = opts.puntillo ?? activePuntillo;
    let tresillo = opts.tresillo ?? activeTresillo;
    let ajustada = false;
    if (duracionEnNegras(duracion, puntillo, tresillo) > windowBeats + 0.001) {
      if (!autoAjustarFigura) {
        if (opts.avisar !== false) {
          notify(
            `No caben ${DURACION_LABELS[duracion].nombre.toLowerCase()}${puntillo ? ' con puntillo' : ''} en los ${formatBeatsLabel(windowBeats)} pulsos libres del compás #${measureNum}.`,
            'alerta'
          );
        }
        return null;
      }
      const fit = largestFigureFitting(windowBeats);
      if (!fit) {
        if (opts.avisar !== false) {
          notify(`No queda espacio libre en el compás #${measureNum}.`, 'alerta');
        }
        return null;
      }
      duracion = fit.duracion;
      puntillo = fit.puntillo;
      tresillo = false;
      ajustada = true;
    }
    const newNote: NotaEventoPartitura = {
      id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      pulsoInicio: Number(preferred.toFixed(3)),
      duracion,
      esSilencio: opts.esSilencio,
      midiConcierto: opts.midiConcierto,
      alteracionExplicita: opts.alteracion ?? activeAlteracion,
      puntillo,
      ligadura: opts.ligadura ?? activeLigadura,
      tresillo,
      dinamica: (opts.dinamica ?? activeDinamica) || undefined,
      articulacion:
        (opts.articulacion ?? activeArticulacion) !== 'ninguna'
          ? opts.articulacion ?? activeArticulacion
          : undefined,
    };
    const updatedList = [...existing.filter((n) => Math.abs(n.pulsoInicio - preferred) > 0.08), newNote].sort(
      (a, b) => a.pulsoInicio - b.pulsoInicio
    );
    const nextComp: ComposicionMusical = {
      ...workingComp,
      pentagramas: workingComp.pentagramas.map((st) =>
        st.id === staff.id
          ? { ...st, notasPorCompas: { ...st.notasPorCompas, [measureNum]: updatedList } }
          : st
      ),
    };
    commitCompositionChange(nextComp);
    setSelectedNoteId(newNote.id);
    if (ajustada) {
      notify(
        `Figura ajustada a ${DURACION_LABELS[duracion].nombre}${puntillo ? ' con puntillo' : ''}: es lo máximo que cabe en el compás #${measureNum}.`,
        'info'
      );
    }
    return newNote;
  };

  const handleStaffMeasureClick = (
    staff: PentagramaInstrumento,
    measureNum: number,
    staffStep: number,
    clickedBeatSlot: number
  ) => {
    if (!currentPermissions.subirBiblioteca && !currentPermissions.editarCoreografias) {
      notify('Tu rol actual es de solo lectura en el editor de partituras.', 'alerta');
      return;
    }
    setSelectedStaffId(staff.id);
    setSelectedMeasureNum(measureNum);
    setSelectedMeasureRangeEnd(measureNum);
    if (inputMode === 'seleccionar') return;
    let midiConcierto = staffStepToConcertMidi(
      staffStep,
      staff.clave,
      staff.semitonosTransposicion,
      isTransposedView
    );
    if (activeAlteracion === 'sostenido') midiConcierto += 1;
    else if (activeAlteracion === 'bemol') midiConcierto -= 1;
    const created = placeEventInMeasure(staff, measureNum, {
      midiConcierto,
      esSilencio: inputMode === 'silencio',
      figurePreferida: activeFigura,
      beatPreferido: clickedBeatSlot,
    });
    if (created && !created.esSilencio) {
      scoreAudioPlayer.triggerInstrumentNote(midiConcierto, staff.timbre, 0.38, 0.2);
    }
  };

  // ===========================================================================
  // INSERCIÓN RÁPIDA POR TECLADO (o teclado MIDI)
  // ===========================================================================
  const staffParaTeclado = (): PentagramaInstrumento | undefined =>
    workingComp.pentagramas.find((s) => s.id === selectedStaffId) ||
    workingComp.pentagramas[0];

  const insertarNotaPorTeclado = (grado: number, forzarMidi?: number) => {
    const staff = staffParaTeclado();
    if (!staff) return;
    const midi =
      forzarMidi !== undefined
        ? forzarMidi
        : 12 * (octavaTeclado + 1) +
          ESCALA_SEMITONOS[grado] +
          (alteracionTeclado === 'sostenido' ? 1 : alteracionTeclado === 'bemol' ? -1 : 0);
    const created = placeEventInMeasure(staff, selectedMeasureNum, {
      midiConcierto: midi,
      esSilencio: false,
      figurePreferida: activeFigura,
      alteracion: alteracionTeclado,
    });
    if (created) {
      scoreAudioPlayer.triggerInstrumentNote(midi, staff.timbre, 0.32, 0.2);
    }
  };

  const insertarSilencioPorTeclado = () => {
    const staff = staffParaTeclado();
    if (!staff) return;
    placeEventInMeasure(staff, selectedMeasureNum, {
      midiConcierto: 60,
      esSilencio: true,
      figurePreferida: activeFigura,
    });
  };

  const aplicarFiguraPorIndice = (idx: number) => {
    const fig = FIGURAS_ORDENADAS[idx];
    if (fig) {
      setActiveFigura(fig);
      if (activeSelectedNoteObj) setSelectedNoteFigure(fig);
      notify(`Figura activa: ${DURACION_LABELS[fig].nombre}`, 'info');
    }
  };

  // ===========================================================================
  // DURACIÓN DE NOTAS: cambio de figura, alargar/acortar y reajuste del compás
  // ===========================================================================
  const reflowMeasure = (
    notes: NotaEventoPartitura[],
    capacity: number
  ): { notes: NotaEventoPartitura[]; dropped: number } => {
    const sorted = [...notes].sort((a, b) => a.pulsoInicio - b.pulsoInicio);
    const out: NotaEventoPartitura[] = [];
    let cursor = 0;
    let dropped = 0;
    sorted.forEach((n) => {
      const dur = calculateEventDurationBeats(n);
      if (cursor >= capacity - 0.001) {
        dropped += 1;
        return;
      }
      const fits = Math.min(dur, capacity - cursor);
      out.push({ ...n, pulsoInicio: Number(cursor.toFixed(3)) });
      cursor += fits;
    });
    return { notes: out, dropped };
  };

  function setSelectedNoteFigure(figura: FiguraDuracion) {
    if (!activeSelectedNoteObj) {
      setActiveFigura(figura);
      return;
    }
    const { staff, measureNum, note } = activeSelectedNoteObj;
    const capacity = getMeasureCapacityBeats(workingComp, measureNum);
    const edited = (staff.notasPorCompas[measureNum] || []).map((n) =>
      n.id === note.id ? { ...n, duracion: figura } : n
    );
    const { notes, dropped } = ajustarCompasAlCambiar
      ? reflowMeasure(edited, capacity)
      : { notes: edited, dropped: 0 };
    commitCompositionChange({
      ...workingComp,
      pentagramas: workingComp.pentagramas.map((st) =>
        st.id === staff.id
          ? { ...st, notasPorCompas: { ...st.notasPorCompas, [measureNum]: notes } }
          : st
      ),
    });
    notify(
      `Duración actualizada a ${DURACION_LABELS[figura].nombre}${
        dropped > 0 ? ` (${dropped} evento(s) ya no caben en el compás)` : ''
      }`,
      dropped > 0 ? 'alerta' : 'exito'
    );
  }

  const nudgeSelectedNoteDuration = (dir: -1 | 1) => {
    // dir = -1 → más larga (la lista está ordenada de mayor a menor duración)
    const current = activeSelectedNoteObj?.note.duracion || activeFigura;
    const idx = FIGURAS_ORDENADAS.indexOf(current);
    const nextIdx = Math.max(0, Math.min(FIGURAS_ORDENADAS.length - 1, idx + dir));
    const next = FIGURAS_ORDENADAS[nextIdx];
    if (activeSelectedNoteObj) setSelectedNoteFigure(next);
    else setActiveFigura(next);
  };

  // ===========================================================================
  // EDIT INDIVIDUAL SELECTED NOTE (Pitch, Duration, Modifiers, Delete)
  // ===========================================================================
  const updateSelectedNote = (patch: Partial<NotaEventoPartitura>) => {
    if (!activeSelectedNoteObj) return;
    const { staff, measureNum, note } = activeSelectedNoteObj;
    const nextMidi = patch.midiConcierto ?? note.midiConcierto;
    const nextComp: ComposicionMusical = {
      ...workingComp,
      pentagramas: workingComp.pentagramas.map((st) =>
        st.id === staff.id
          ? {
              ...st,
              notasPorCompas: {
                ...st.notasPorCompas,
                [measureNum]: (st.notasPorCompas[measureNum] || []).map((n) =>
                  n.id === note.id ? { ...n, ...patch } : n
                ),
              },
            }
          : st
      ),
    };
    commitCompositionChange(nextComp);
    if (patch.midiConcierto !== undefined && !note.esSilencio) {
      scoreAudioPlayer.triggerInstrumentNote(nextMidi, staff.timbre, 0.32, 0.18);
    }
  };
  const deleteSelectedNote = () => {
    if (!activeSelectedNoteObj) return;
    const { staff, measureNum, note } = activeSelectedNoteObj;
    const remaining = (staff.notasPorCompas[measureNum] || []).filter(
      (n) => n.id !== note.id
    );
    // Re-pack beat positions cleanly
    let cursor = 0;
    const repacked = remaining.map((n) => {
      const updated = { ...n, pulsoInicio: Number(cursor.toFixed(3)) };
      cursor += calculateEventDurationBeats(n);
      return updated;
    });
    const nextComp: ComposicionMusical = {
      ...workingComp,
      pentagramas: workingComp.pentagramas.map((st) =>
        st.id === staff.id
          ? {
              ...st,
              notasPorCompas: {
                ...st.notasPorCompas,
                [measureNum]: repacked,
              },
            }
          : st
      ),
    };
    commitCompositionChange(nextComp);
    setSelectedNoteId(null);
    notify('Nota o silencio eliminado del compás.', 'info');
  };
  // ===========================================================================
  // MEASURE & SECTION OPERATIONS (Insert, Delete, Copy, Paste, Duplicate, Transpose)
  // ===========================================================================
  const handleInsertMeasure = (afterCurrent = true) => {
    const insertIdx = afterCurrent
      ? selectedMeasureNum
      : Math.max(0, selectedMeasureNum - 1);
    const totalNew = workingComp.compases.length + 1;
    const nextCompases = Array.from({ length: totalNew }).map((_, i) => ({
      numero: i + 1,
      barraFin: (i === totalNew - 1 ? 'final' : 'simple') as BarraCompasTipo,
    }));
    const nextPentagramas = workingComp.pentagramas.map((st) => {
      const newMap: Record<number, NotaEventoPartitura[]> = {};
      for (let m = 1; m <= totalNew; m++) {
        if (m <= insertIdx) {
          newMap[m] = st.notasPorCompas[m] || [];
        } else if (m === insertIdx + 1) {
          newMap[m] = [];
        } else {
          newMap[m] = st.notasPorCompas[m - 1] || [];
        }
      }
      return { ...st, notasPorCompas: newMap };
    });
    commitCompositionChange({
      ...workingComp,
      compases: nextCompases,
      pentagramas: nextPentagramas,
    });
    setSelectedMeasureNum(insertIdx + 1);
    setSelectedMeasureRangeEnd(insertIdx + 1);
    notify(`Compás #${insertIdx + 1} insertado correctamente.`, 'exito');
  };
  const handleDeleteMeasure = () => {
    if (workingComp.compases.length <= 1) {
      notify('La partitura debe conservar al menos 1 compás.', 'alerta');
      return;
    }
    const delNum = selectedMeasureNum;
    const totalNew = workingComp.compases.length - 1;
    const nextCompases = workingComp.compases
      .filter((c) => c.numero !== delNum)
      .map((c, idx) => ({ ...c, numero: idx + 1 }));
    const nextPentagramas = workingComp.pentagramas.map((st) => {
      const newMap: Record<number, NotaEventoPartitura[]> = {};
      let targetM = 1;
      for (let m = 1; m <= workingComp.compases.length; m++) {
        if (m === delNum) continue;
        newMap[targetM++] = st.notasPorCompas[m] || [];
      }
      return { ...st, notasPorCompas: newMap };
    });
    commitCompositionChange({
      ...workingComp,
      compases: nextCompases,
      pentagramas: nextPentagramas,
    });
    setSelectedMeasureNum(Math.min(delNum, totalNew));
    setSelectedMeasureRangeEnd(Math.min(delNum, totalNew));
    notify(`Compás #${delNum} eliminado.`, 'info');
  };
  const handleCopyMeasures = () => {
    const startM = Math.min(selectedMeasureNum, selectedMeasureRangeEnd);
    const endM = Math.max(selectedMeasureNum, selectedMeasureRangeEnd);
    const staff =
      workingComp.pentagramas.find((s) => s.id === selectedStaffId) ||
      workingComp.pentagramas[0];
    if (!staff) return;
    const copied: Array<NotaEventoPartitura[]> = [];
    for (let m = startM; m <= endM; m++) {
      copied.push(JSON.parse(JSON.stringify(staff.notasPorCompas[m] || [])));
    }
    setClipboardMeasures({ sourceStaffId: staff.id, measures: copied });
    notify(
      `Copiados ${copied.length} compás(es) (${startM}–${endM}) de ${staff.nombreMostrar}.`,
      'info'
    );
  };
  const handlePasteMeasures = () => {
    if (!clipboardMeasures) {
      notify('Primero selecciona y copia uno o más compases.', 'alerta');
      return;
    }
    const targetStaffId = selectedStaffId || workingComp.pentagramas[0]?.id;
    const startM = selectedMeasureNum;
    const nextPentagramas = workingComp.pentagramas.map((st) => {
      if (st.id !== targetStaffId) return st;
      const nextMap = { ...st.notasPorCompas };
      clipboardMeasures.measures.forEach((notesList, offset) => {
        const destM = startM + offset;
        if (destM <= workingComp.compases.length) {
          nextMap[destM] = notesList.map((n) => ({
            ...n,
            id: `n-paste-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          }));
        }
      });
      return { ...st, notasPorCompas: nextMap };
    });
    commitCompositionChange({ ...workingComp, pentagramas: nextPentagramas });
    notify(`Compases pegados a partir del compás #${startM}.`, 'exito');
  };
  const handleDuplicateSection = () => {
    const startM = Math.min(selectedMeasureNum, selectedMeasureRangeEnd);
    const endM = Math.max(selectedMeasureNum, selectedMeasureRangeEnd);
    const countToDup = endM - startM + 1;
    const oldTotal = workingComp.compases.length;
    const newTotal = oldTotal + countToDup;
    const nextCompases = Array.from({ length: newTotal }).map((_, i) => ({
      numero: i + 1,
      barraFin: (i === newTotal - 1 ? 'final' : 'simple') as BarraCompasTipo,
    }));
    const nextPentagramas = workingComp.pentagramas.map((st) => {
      const nextMap = { ...st.notasPorCompas };
      for (let i = 0; i < countToDup; i++) {
        const srcNotes = st.notasPorCompas[startM + i] || [];
        nextMap[oldTotal + 1 + i] = srcNotes.map((n) => ({
          ...n,
          id: `n-dup-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
        }));
      }
      return { ...st, notasPorCompas: nextMap };
    });
    commitCompositionChange({
      ...workingComp,
      compases: nextCompases,
      pentagramas: nextPentagramas,
    });
    notify(`Sección de compases ${startM}–${endM} duplicada al final de la partitura.`, 'exito');
  };
  const handleTransposeFragmentOrScore = (semitones: number, onlySelectedMeasures = false) => {
    const startM = Math.min(selectedMeasureNum, selectedMeasureRangeEnd);
    const endM = Math.max(selectedMeasureNum, selectedMeasureRangeEnd);
    const nextPentagramas = workingComp.pentagramas.map((st) => {
      if (st.esPercusion) return st;
      const nextMap: Record<number, NotaEventoPartitura[]> = {};
      Object.keys(st.notasPorCompas).forEach((mStr) => {
        const mNum = Number(mStr);
        const inRange = !onlySelectedMeasures || (mNum >= startM && mNum <= endM);
        nextMap[mNum] = (st.notasPorCompas[mNum] || []).map((n) =>
          inRange && !n.esSilencio
            ? { ...n, midiConcierto: Math.max(28, Math.min(96, n.midiConcierto + semitones)) }
            : n
        );
      });
      return { ...st, notasPorCompas: nextMap };
    });
    commitCompositionChange({
      ...workingComp,
      pentagramas: nextPentagramas,
    });
    notify(
      `${onlySelectedMeasures ? `Fragmento (compases ${startM}-${endM})` : 'Partitura completa'} transpuesto ${semitones > 0 ?`+${semitones}` : semitones} semitono(s).`,
      'exito'
    );
  };
  // ===========================================================================
  // ADD / REORDER / REMOVE INSTRUMENTS (Section 3 & Section 4)
  // ===========================================================================
  const handleAddInstrumentFromCatalog = (cat: InstrumentoCatalogo) => {
    const countSame = workingComp.pentagramas.filter(
      (s) => s.instrumentoId === cat.id
    ).length;
    const newStaff: PentagramaInstrumento = {
      id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      instrumentoId: cat.id,
      nombreMostrar: countSame > 0 ? `${cat.nombre} ${countSame + 1}` : cat.nombre,
      abreviatura: cat.codigo.split('-')[0],
      clave: cat.claveDefecto,
      semitonosTransposicion: cat.semitonosTransposicion,
      esPercusion: cat.esPercusion,
      timbre: cat.timbre,
      midiProgram: cat.midiProgram,
      volumen: 90,
      mute: false,
      solo: false,
      notasPorCompas: {},
    };
    commitCompositionChange({
      ...workingComp,
      pentagramas: [...workingComp.pentagramas, newStaff],
    });
    setSelectedStaffId(newStaff.id);
    notify(`Pentagrama de "${newStaff.nombreMostrar}" añadido a la composición.`, 'exito');
  };
  const handleAddCustomInstrument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customInstForm.nombre.trim()) return;
    const newStaff: PentagramaInstrumento = {
      id: `st-custom-${Date.now()}`,
      instrumentoId: 'custom',
      nombreMostrar: customInstForm.nombre.trim(),
      abreviatura: customInstForm.abreviatura.trim() || 'Inst.',
      clave: customInstForm.clave,
      semitonosTransposicion: customInstForm.semitonosTransposicion,
      esPercusion: customInstForm.esPercusion,
      timbre: customInstForm.esPercusion ? 'snare' : 'brass_high',
      midiProgram: 56,
      volumen: 90,
      mute: false,
      solo: false,
      notasPorCompas: {},
    };
    commitCompositionChange({
      ...workingComp,
      pentagramas: [...workingComp.pentagramas, newStaff],
    });
    setShowCustomInstModal(false);
    notify(`Instrumento configurable "${newStaff.nombreMostrar}" añadido.`, 'exito');
  };
  const handleMoveInstrumentOrder = (idx: number, dir: -1 | 1) => {    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= workingComp.pentagramas.length) return;
    const copy = [...workingComp.pentagramas];
    const [removed] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, removed);
    commitCompositionChange({ ...workingComp, pentagramas: copy });
  };
  const handleRemoveInstrumentStaff = (staffId: string) => {
    if (workingComp.pentagramas.length <= 1) {
      notify('La composición debe tener al menos un pentagrama.', 'alerta');
      return;
    }
    commitCompositionChange({
      ...workingComp,
      pentagramas: workingComp.pentagramas.filter((s) => s.id !== staffId),
    });
    notify('Pentagrama eliminado de la composición.', 'info');
  };
  // ===========================================================================
  // PLAYBACK CONTROLS (Section 5)
  // ===========================================================================
  const handleStartPlayback = () => {
    scoreAudioPlayer.setMasterVolume(masterVol / 100);
    setIsPlaying(true);
    setIsPaused(false);
    const onlyStaff =
      scoreViewMode === 'particella'
        ? selectedParticellaStaffId
        : playbackMode === 'instrumento_activo'
        ? selectedStaffId
        : null;
    scoreAudioPlayer.playComposition(workingComp, {
      onlyStaffId: onlyStaff,
      bpmOverride: workingComp.bpm,
      startFromMeasure: isPaused ? playingMeasureNum : 1,
      onProgress: (mNum, beatInM) => {
        setPlayingMeasureNum(mNum);
        setPlayingBeatInMeasure(beatInM);
      },
      onEnded: () => {
        setIsPlaying(false);
        setIsPaused(false);
        setPlayingMeasureNum(1);
        setPlayingBeatInMeasure(0);
      },
    });
  };
  const handlePausePlayback = () => {
    scoreAudioPlayer.pause();
    setIsPlaying(false);
    setIsPaused(true);
  };
  const handleStopPlayback = () => {
    scoreAudioPlayer.stop();
    setIsPlaying(false);
    setIsPaused(false);
    setPlayingMeasureNum(1);
    setPlayingBeatInMeasure(0);
  };
  // ===========================================================================
  // EXPORT & IMPORT FUNCTIONS (Section 8: PDF, MIDI, MusicXML, PNG, Native)
  // ===========================================================================
  const handleExportMIDI = () => {
    const blob = exportCompositionToMidiBlob(workingComp);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${workingComp.titulo.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.mid`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify('Archivo MIDI Estándar (.mid) exportado correctamente.', 'exito');
  };
  const handleExportMusicXML = () => {
    const xml = exportCompositionToMusicXML(workingComp, isTransposedView);
    const blob = new Blob([xml], { type: 'application/vnd.recordare.musicxml+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${workingComp.titulo.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.musicxml`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify('Partitura exportada en formato estándar MusicXML 4.0 (.musicxml).', 'exito');
  };
  const handleExportNativeFile = () => {
    const blob = new Blob([JSON.stringify(workingComp, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${workingComp.titulo.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.marchcore.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify('Archivo editable del sistema (.marchcore.json) descargado.', 'exito');
  };
  const handleExportPNG = () => {
    if (!scoreSvgRef.current) return;
    const svgData = new XMLSerializer().serializeToString(scoreSvgRef.current);
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1800;
      canvas.height = Math.max(900, visibleStaves.length * 240 + 260);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const pngUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = pngUrl;
        const suffix =
          scoreViewMode === 'particella'
            ? `_${visibleStaves[0]?.nombreMostrar.toLowerCase().replace(/\s+/g, '_')}`
            : '_score_general';
        link.download = `${workingComp.titulo.toLowerCase().replace(/[^a-z0-9]+/g, '_')}${suffix}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        notify('Imagen de alta resolución de la partitura exportada (.png).', 'exito');
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };
  const handlePrintOrExportPDF = () => {
    if (!scoreSvgRef.current) return;
    const svgMarkup = new XMLSerializer().serializeToString(scoreSvgRef.current);
    const bandaName =
      db.bandas.find((b) => b.id === workingComp.bandaId)?.nombre || 'Banda Estudiantil';
    const partLabel =
      scoreViewMode === 'particella'
        ? `PARTICELLA INDIVIDUAL: ${visibleStaves[0]?.nombreMostrar}`
        : 'PARTITURA GENERAL (FULL SCORE)';
    const htmlDoc = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>${workingComp.titulo} — ${partLabel}</title>
  <style>
    * { box-sizing: border-box; font-family: 'Georgia', 'Times New Roman', serif; }
    body { margin: 0; padding: 28px; background: #fff; color: #0f172a; }
    .toolbar { font-family: sans-serif; background: #0A1628; color: white; padding: 12px 18px; border-radius: 8px; display: flex;justify-content: space-between; align-items: center; margin-bottom: 20px; }
    .btn { background: #0EA5E9; color: #060D1A; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 800; cursor: pointer; }
    .header { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 14px; margin-bottom: 18px; }
    .badge { font-family: sans-serif; font-size: 11px; font-weight: 800; letter-spacing: 0.14em; color: #0284C7; text-transform: uppercase; }
    h1 { margin: 6px 0 4px; font-size: 28px; }
    h2 { margin: 0 0 10px; font-size: 15px; font-weight: normal; font-style: italic; color: #334155; }
    .meta-bar { display: flex; justify-content: space-between; font-size: 13px; margin-top: 10px; font-family: sans-serif; }
    .svg-wrap { width: 100%; overflow: visible; }
    svg { width: 100%; height: auto; }
    @media print { .toolbar { display: none !important; } body { padding: 10px; } }
  </style>
</head>
<body>
  <div class="toolbar">
    <span>Edición Impresa Oficial — <strong>${workingComp.titulo} (${partLabel})</strong></span>
    <button class="btn" onclick="window.print()">Imprimir / Guardar como PDF</button>
  </div>
  <div class="header">
    <div class="badge">${bandaName} • ${partLabel} • ${isTransposedView ? 'PARTITURA TRANSPUESTA' : 'TONO DE CONCIERTO (DO)'}</div>
    <h1>${workingComp.titulo}</h1>
    <h2>${workingComp.subtitulo || workingComp.genero}</h2>
    <div class="meta-bar">
      <span><strong>Tempo:</strong> ♩ = ${workingComp.bpm} BPM (${workingComp.indicacionCompas})</span>
      <span><strong>Compositor:</strong> ${workingComp.compositor} | <strong>Arreglista:</strong> ${workingComp.arreglista}</span>
    </div>
  </div>
  <div class="svg-wrap">${svgMarkup}</div>
</body>
</html>`;
    const win = window.open('', '_blank', 'width=1150,height=820');
    if (win) {
      win.document.open();
      win.document.write(htmlDoc);
      win.document.close();
      setTimeout(() => {
        try {
          win.focus();
          win.print();
        } catch {
          // ignore
        }
      }, 350);
    } else {
      const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${workingComp.titulo.toLowerCase().replace(/\s+/g, '_')}_partitura.html`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  };
  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportErrorMsg(null);
    const ext = file.name.toLowerCase();
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      if (ext.endsWith('.json')) {
        try {
          const parsed = JSON.parse(text);
          if (!parsed.titulo || !Array.isArray(parsed.pentagramas) || !Array.isArray(parsed.compases)) {
            setImportErrorMsg(
              'El archivo JSON no contiene la estructura válida de una composición MARCHCORE (faltan pentagramas o compases).'
            );
            return;
          }
          const imported: ComposicionMusical = {
            ...parsed,
            id: `comp-imp-${Date.now()}`,
            actualizadoEn: new Date().toLocaleString('es-ES'),
          };
          saveComposicion(imported);
          setActiveCompId(imported.id);
          setWorkingComp(imported);
          notify(`Composición "${imported.titulo}" importada con éxito.`, 'exito');
        } catch {
          setImportErrorMsg('El archivo JSON está dañado o tiene un formato inválido.');
        }
        return;
      }
      if (ext.endsWith('.xml') || ext.endsWith('.musicxml')) {
        const res = parseMusicXMLToComposition(text, workingComp.bandaId);
        if (!res.ok || !res.composition) {
          setImportErrorMsg(res.error || 'Formato MusicXML no compatible.');
          return;
        }
        saveComposicion(res.composition);
        setActiveCompId(res.composition.id);
        setWorkingComp(res.composition);
        notify(`Archivo MusicXML "${res.composition.titulo}" importado y validado.`, 'exito');
        return;
      }
      setImportErrorMsg(
        `El archivo "${file.name}" no tiene un formato compatible. Por favor sube un archivo .musicxml, .xml o .marchcore.json.`
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };
  // ===========================================================================
  // CREATE NEW COMPOSITION FROM SCRATCH (Section 7)
  // ===========================================================================
  const handleCreateNewComposition = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompForm.titulo.trim()) return;
    const numM = Math.max(1, Math.min(32, newCompForm.numCompases));
    const compases = Array.from({ length: numM }).map((_, idx) => ({
      numero: idx + 1,
      barraInicio: (idx === 0 ? 'simple' : undefined) as BarraCompasTipo | undefined,
      barraFin: (idx === numM - 1 ? 'final' : 'simple') as BarraCompasTipo,
    }));
    const defaultInstruments = [
      CATALOGO_INSTRUMENTOS_BANDA[0], // Trompeta Bb
      CATALOGO_INSTRUMENTOS_BANDA[3], // Sax Alto Eb
      CATALOGO_INSTRUMENTOS_BANDA[6], // Trombón Do
      CATALOGO_INSTRUMENTOS_BANDA[13], // Redoblante
    ];
    const created: ComposicionMusical = {
      id: `comp-${Date.now()}`,
      bandaId: newCompForm.bandaId,
      titulo: newCompForm.titulo.trim(),
      subtitulo: newCompForm.subtitulo.trim() || 'Arreglo Original para Banda Estudiantil',
      compositor: newCompForm.compositor.trim() || 'Instructor MBM',
      arreglista: newCompForm.arreglista.trim() || 'Instructor MBM',
      descripcion: newCompForm.descripcion.trim(),
      observaciones: newCompForm.observaciones.trim(),
      genero: newCompForm.genero,
      dificultad: newCompForm.dificultad,
      carpeta: newCompForm.carpeta.trim() || 'General',
      fechaCreacion: new Date().toISOString().slice(0, 10),
      actualizadoEn: new Date().toLocaleString('es-ES'),
      autor: 'Instructor MBM',
      tonalidadConcierto: newCompForm.tonalidadConcierto,
      indicacionCompas: newCompForm.indicacionCompas,
      bpm: newCompForm.bpm,
      anacrusaPulsos: 0,
      compases,
      pentagramas: defaultInstruments.map((cat, idx) => ({
        id: `st-new-${Date.now()}-${idx}`,
        instrumentoId: cat.id,
        nombreMostrar: cat.nombre,
        abreviatura: cat.codigo.split('-')[0],
        clave: cat.claveDefecto,
        semitonosTransposicion: cat.semitonosTransposicion,
        esPercusion: cat.esPercusion,
        timbre: cat.timbre,
        midiProgram: cat.midiProgram,
        volumen: 90,
        mute: false,
        solo: false,
        notasPorCompas: {},
      })),
    };
    saveComposicion(created);
    setActiveCompId(created.id);
    setWorkingComp(created);
    setSelectedStaffId(created.pentagramas[0].id);
    setSelectedParticellaStaffId(created.pentagramas[0].id);
    setShowNewCompModal(false);
  };
  // Filtered library list
  const uniqueFolders = useMemo(() => {
    const s = new Set(composicionesList.map((c) => c.carpeta));
    return Array.from(s);
  }, [composicionesList]);
  const filteredLibrary = useMemo(() => {
    return composicionesList.filter((c) => {
      if (filterFolder !== 'todas' && c.carpeta !== filterFolder) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          c.titulo.toLowerCase().includes(q) ||
          c.compositor.toLowerCase().includes(q) ||
          c.genero.toLowerCase().includes(q) ||
          c.carpeta.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [composicionesList, filterFolder, searchQuery]);
  // SVG layout dimensions
  const leftMarginWidth = 215;
  const measureWidth = 225;
  const totalMeasures = workingComp.compases.length;
  const svgWidth = Math.max(960, leftMarginWidth + totalMeasures * measureWidth + 50);
  const svgHeight = Math.max(280, visibleStaves.length * staffSpacing + 90);
  const beatsPerMeasure = getBeatsPerMeasure(workingComp.indicacionCompas);
  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-[70] bg-[#060D1A] overflow-y-auto overflow-x-hidden p-3 lg:p-4 space-y-3'
          : 'space-y-3 overflow-x-hidden min-w-0'
      }
    >
      {/* MODO PANTALLA COMPLETA: sólo se muestra un botón para volver al menú */}
      {isFullscreen && (
        <div className="sticky top-0 z-[75] flex items-center justify-between gap-3 -mx-3 lg:-mx-5 -mt-3 lg:-mt-5 mb-1 px-4 py-2.5 bg-[#0A1628] border-b border-sky-500/40 shadow-lg backdrop-blur">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center shrink-0">
              <Music className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-widest text-sky-400">
                Modo pantalla completa
              </div>
              <div className="text-sm font-extrabold text-white truncate">
                {workingComp.titulo}
              </div>
            </div>
          </div>
          <button
            onClick={() => setIsFullscreen(false)}
            className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-extrabold flex items-center gap-2 shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Volver al menú
          </button>
        </div>
      )}
      {/* =====================================================================
          BARRA SUPERIOR: COMPOSICIÓN, GUARDAR, DESHACER/REHACER, VISTA Y EXPORTACIÓN
         ===================================================================== */}
      <div className="bg-[#0A1628] border border-sky-500/35 rounded-2xl p-3 sm:p-4 shadow-xl min-w-0 space-y-2.5">
        {/* Fila 1: Partitura activa + Navegación atrás/adelante + Controles de visualización */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 min-w-0">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-sky-500/25 shrink-0">
              <Music className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400 truncate">
                  Editor Musical
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1 shrink-0">
                  <CheckCircle2 className="w-3 h-3" />
                  Auto-guardado
                </span>
              </div>
              <div className="mt-1 min-w-0">
                <select
                  value={activeCompId}
                  onChange={(e) => handleSelectComposition(e.target.value)}
                  className="w-full sm:w-auto max-w-full min-w-0 truncate h-9 bg-[#060D1A] border border-slate-700 hover:border-sky-400 rounded-xl px-3 text-sm font-extrabold text-white focus:outline-none"
                >
                  {composicionesList.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.titulo} ({c.indicacionCompas} • {c.bpm} BPM)
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs overflow-x-auto pb-0.5 shrink-0">
            <div className="inline-flex items-center bg-[#060D1A] border border-slate-700 rounded-xl p-0.5 shrink-0">
              <button
                onClick={handleUndo}
                disabled={undoStack.length === 0}
                title="Deshacer último cambio (Undo)"
                className="h-8 w-8 flex items-center justify-center rounded-lg hover:bg-slate-800 disabled:opacity-35 text-slate-200 transition"
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <div className="w-px h-5 bg-slate-800" />
              <button
                onClick={handleRedo}
                disabled={redoStack.length === 0}
                title="Rehacer cambio (Redo)"
                className="h-8 w-8 flex items-center justify-center rounded-lg hover:bg-slate-800 disabled:opacity-35 text-slate-200 transition"
              >
                <Redo2 className="w-4 h-4" />
              </button>
            </div>
            <button
              onClick={() => setShowToolsPanel((v) => !v)}
              title={showToolsPanel ? 'Ocultar panel de herramientas para ampliar la partitura' : 'Mostrar panel de herramientas'}
              className="h-9 px-3 rounded-xl font-bold border border-slate-700 bg-[#060D1A] hover:bg-slate-800 text-slate-200 flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
            >
              {showToolsPanel ? <PanelLeftClose className="w-4 h-4 text-sky-400" /> : <PanelLeftOpen className="w-4 h-4 text-sky-400" />}
              <span>{showToolsPanel ? 'Ocultar panel' : 'Mostrar panel'}</span>
            </button>
            {!isFullscreen && (
              <button
                onClick={() => setIsFullscreen(true)}
                title="Modo pantalla completa (oculta el menú lateral)"
                className="h-9 px-3 rounded-xl font-bold border border-slate-700 bg-[#060D1A] text-slate-200 hover:bg-slate-800 flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
              >
                <Maximize2 className="w-4 h-4 text-sky-400" />
                <span>Pantalla completa</span>
              </button>
            )}
          </div>
        </div>

        {/* Fila 2: Herramientas musicales principales (Teclado, Vista, Partitura General y Particellas) */}
        <div className="flex items-center gap-2 text-xs overflow-x-auto pb-0.5 pt-2.5 border-t border-slate-800/80 min-w-0">
          <button
            onClick={() => setShowKeyboardModal(true)}
            title="Escribir notas con el teclado de la computadora o un teclado MIDI"
            className="h-9 px-3 rounded-xl font-bold border border-slate-700 bg-[#060D1A] hover:bg-slate-800 text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Keyboard className="w-4 h-4 text-sky-400" />
            <span>Teclado</span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-sky-300">
              Oct {octavaTeclado}
            </span>
          </button>
          <button
            onClick={() => setIsTransposedView(!isTransposedView)}
            className={`h-9 px-3 rounded-xl font-bold border flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
              isTransposedView
                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                : 'bg-sky-500/20 border-sky-400 text-sky-300'
            }`}
            title="Alternar entre Tono de Concierto (Do) y Partitura Transpuesta para cada instrumento (Si♭, Mi♭, Fa)"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isTransposedView ? 'Vista: Transpuesta (Si♭/Mi♭)' : 'Vista: Tono Concierto (Do)'}</span>
          </button>
          <div className="inline-flex items-center h-9 bg-[#060D1A] border border-slate-700 rounded-xl p-0.5 shrink-0">
            <button
              onClick={() => setScoreViewMode('general')}
              className={`h-8 px-3 rounded-lg font-bold transition whitespace-nowrap ${
                scoreViewMode === 'general'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Partitura General
            </button>
            <button
              onClick={() => {
                setScoreViewMode('particella');
                if (!selectedParticellaStaffId && workingComp.pentagramas[0]) {
                  setSelectedParticellaStaffId(workingComp.pentagramas[0].id);
                }
              }}
              className={`h-8 px-3 rounded-lg font-bold transition whitespace-nowrap ${
                scoreViewMode === 'particella'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Particellas
            </button>
          </div>
          {scoreViewMode === 'particella' && (
            <select
              value={selectedParticellaStaffId}
              onChange={(e) => setSelectedParticellaStaffId(e.target.value)}
              className="h-9 min-w-[160px] max-w-full truncate bg-[#060D1A] border border-sky-400 rounded-xl px-3 text-sky-300 font-bold shrink-0"
            >
              {workingComp.pentagramas.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.nombreMostrar}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Fila 3: Archivo y exportación (Importar, Nueva Partitura, Guardar, PDF, MIDI, MusicXML, PNG) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs pt-2.5 border-t border-slate-800/80 min-w-0">
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 min-w-0">
            <label
              className="h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 font-bold border border-slate-700 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition"
              title="Importar partitura MusicXML (.musicxml/.xml) o archivo nativo (.marchcore.json)"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Importar</span>
              <input
                type="file"
                accept=".xml,.musicxml,.json"
                onChange={handleImportFile}
                className="hidden"
              />
            </label>
            <button
              onClick={() => setShowNewCompModal(true)}
              className="h-9 px-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-400/40 font-bold flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nueva Partitura</span>
            </button>
            <button
              onClick={() => saveComposicion(workingComp, false)}
              className="h-9 px-3.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold flex items-center gap-1.5 shadow-lg shadow-sky-500/20 whitespace-nowrap shrink-0 transition"
            >
              <Save className="w-4 h-4" />
              <span>Guardar</span>
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 min-w-0">
            <button
              onClick={handlePrintOrExportPDF}
              className="h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold border border-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
              title="Exportar e Imprimir PDF"
            >
              <Printer className="w-3.5 h-3.5 text-rose-400" />
              <span>PDF</span>
            </button>
            <button
              onClick={handleExportMIDI}
              className="h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold border border-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
              title="Exportar archivo MIDI estándar (.mid)"
            >
              <Download className="w-3.5 h-3.5 text-amber-400" />
              <span>MIDI</span>
            </button>
            <button
              onClick={handleExportMusicXML}
              className="h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold border border-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
              title="Exportar en formato editable MusicXML 4.0 (.musicxml)"
            >
              <FileText className="w-3.5 h-3.5 text-sky-400" />
              <span>MusicXML</span>
            </button>
            <button
              onClick={handleExportPNG}
              className="h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold border border-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
              title="Exportar imagen PNG de la partitura"
            >
              <span>PNG</span>
            </button>
          </div>
        </div>
        {importErrorMsg && (
          <div className="mt-3 p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{importErrorMsg}</span>
            </div>
            <button onClick={() => setImportErrorMsg(null)} className="text-rose-300 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
      {/* =====================================================================
          CUERPO PRINCIPAL DEL ESTUDIO: PANEL LATERAL (4 COLS) + LIENZO DE PARTITURA (8 COLS)
         ===================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start min-w-0">
        {/* PANEL LATERAL DE INSTRUMENTOS Y HERRAMIENTAS MUSICALES */}
        {showToolsPanel && (
        <div className="xl:col-span-4 space-y-3 min-w-0 xl:max-h-[calc(100vh-185px)] xl:overflow-y-auto xl:pr-1">
          {/* Category Switcher Tabs */}
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#0A1628] border border-slate-800 text-[11px] font-bold">
            {[
              { id: 'notacion', label: '♩ Figuras' },
              { id: 'instrumentos', label: '🎺 Instrum.' },
              { id: 'edicion', label: '✂ Compases' },
              { id: 'biblioteca', label: '📁 Archivo' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setSideTab(t.id as typeof sideTab)}
                className={`py-2 rounded-lg transition ${
                  sideTab === t.id
                    ? 'bg-sky-500 text-slate-950 font-extrabold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          {/* TAB 1: NOTACIÓN, FIGURAS, SILENCIOS, ALTERACIONES Y EXPRESIONES */}
          {sideTab === 'notacion' && (
            <div className="rounded-2xl bg-[#0A1628] border border-slate-800 p-4 space-y-4 text-xs">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400 block mb-2">
                  1. Modo de Escritura en Pentagrama
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'nota', label: '♩ Escribir Nota' },
                    { id: 'silencio', label: '𝄽 Escribir Silencio' },
                    { id: 'seleccionar', label: '↖ Seleccionar' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setInputMode(m.id as typeof inputMode)}
                      className={`py-2 px-2 rounded-xl font-bold border transition ${
                        inputMode === m.id
                          ? 'bg-sky-500 text-slate-950 border-sky-400'
                          : 'bg-[#060D1A] text-slate-300 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
              {/* 7 Note Figures: Redonda -> Semifusa */}
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400 block mb-2">
                  2. Figuras Musicales y Duraciones (Redonda a Semifusa)
                </span>
                <div className="grid grid-cols-4 sm:grid-cols-7 xl:grid-cols-4 gap-1.5">
                  {FIGURAS_ORDEN.map((fig) => {
                    const info = DURACION_LABELS[fig];
                    const active = activeFigura === fig;
                    return (
                      <button
                        key={fig}
                        onClick={() => setActiveFigura(fig)}
                        className={`p-2 rounded-xl border text-center transition ${
                          active
                            ? 'bg-sky-500/20 border-sky-400 text-white ring-1 ring-sky-400'
                            : 'bg-[#060D1A] border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="text-lg font-serif leading-none text-sky-300">
                          {info.simbolo}
                        </div>
                        <div className="text-[10px] font-bold mt-1">{info.nombre}</div>
                        <div className="text-[9px] text-slate-400">{info.fraccion}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
              {/* Accidentals & Rhythmic Modifiers */}
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400 block mb-2">
                  3. Alteraciones, Puntillo, Ligadura y Tresillo
                </span>
                <div className="grid grid-cols-4 gap-1.5 mb-2">
                  {[
                    { id: 'ninguna', label: 'Según Arm.', sym: 'Auto' },
                    { id: 'sostenido', label: 'Sostenido', sym: '♯' },
                    { id: 'bemol', label: 'Bemol', sym: '♭' },
                    { id: 'becuadro', label: 'Becuadro', sym: '♮' },
                  ].map((alt) => (
                    <button
                      key={alt.id}
                      onClick={() => setActiveAlteracion(alt.id as AlteracionNota)}
                      className={`py-2 px-2 rounded-xl border text-center transition ${
                        activeAlteracion === alt.id
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300 font-bold'
                          : 'bg-[#060D1A] border-slate-800 text-slate-300'
                      }`}
                    >
                      <div className="text-sm font-bold">{alt.sym}</div>
                      <div className="text-[10px]">{alt.label}</div>
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    onClick={() => setActivePuntillo(!activePuntillo)}
                    className={`py-2 px-2 rounded-xl border font-bold transition ${
                      activePuntillo
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : 'bg-[#060D1A] border-slate-800 text-slate-400'
                    }`}
                  >
                    • Puntillo (+50%)
                  </button>
                  <button
                    onClick={() => setActiveLigadura(!activeLigadura)}
                    className={`py-2 px-2 rounded-xl border font-bold transition ${
                      activeLigadura
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : 'bg-[#060D1A] border-slate-800 text-slate-400'
                    }`}
                  >
                    ⌒ Ligadura
                  </button>
                  <button
                    onClick={() => setActiveTresillo(!activeTresillo)}
                    className={`py-2 px-2 rounded-xl border font-bold transition ${
                      activeTresillo
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : 'bg-[#060D1A] border-slate-800 text-slate-400'
                    }`}
                  >
                    ┌3┐ Tresillo
                  </button>
                </div>
              </div>
              {/* Dynamics & Articulations */}
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400 block mb-2">
                  4. Dinámicas y Articulaciones
                </span>
                <div className="flex flex-wrap gap-1 mb-2">
                  <button
                    onClick={() => setActiveDinamica('')}
                    className={`px-2 py-1 rounded-lg border text-[11px] ${
                      activeDinamica === ''
                        ? 'bg-sky-500 text-slate-950 font-bold border-sky-400'
                        : 'bg-[#060D1A] border-slate-800 text-slate-400'
                    }`}
                  >
                    Sin din.
                  </button>
                  {DINAMICAS_ORDEN.map((d) => (
                    <button
                      key={d}
                      onClick={() => setActiveDinamica(d)}
                      className={`px-2.5 py-1 rounded-lg border font-serif italic font-bold text-xs ${
                        activeDinamica === d
                          ? 'bg-sky-500 text-slate-950 border-sky-400'
                          : 'bg-[#060D1A] border-slate-800 text-slate-200'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {ARTICULACIONES_ORDEN.map((art) => (
                    <button
                      key={art.id}
                      onClick={() => setActiveArticulacion(art.id)}
                      className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold transition ${
                        activeArticulacion === art.id
                          ? 'bg-purple-500/20 border-purple-400 text-purple-200'
                          : 'bg-[#060D1A] border-slate-800 text-slate-400'
                      }`}
                    >
                      {art.sym} {art.label}
                    </button>
                  ))}
                </div>
              </div>
              {/* Individual Note Inspector when a note is selected */}
              {activeSelectedNoteObj && (
                <div className="p-3.5 rounded-xl bg-[#060D1A] border border-sky-500/50 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold text-sky-400 uppercase">
                      Nota Seleccionada • Compás #{activeSelectedNoteObj.measureNum}
                    </span>
                    <button
                      onClick={deleteSelectedNote}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white font-bold text-[11px] flex items-center gap-1 transition"
                    >
                      <Trash2 className="w-3 h-3" />
                      Eliminar Nota
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                      <span className="text-slate-400 block">Altura Concierto:</span>
                      <strong className="text-white">
                        {activeSelectedNoteObj.note.esSilencio
                          ? 'Silencio'
                          : midiToPitchInfo(activeSelectedNoteObj.note.midiConcierto).noteNameEs}
                      </strong>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                      <span className="text-slate-400 block">Altura Transpuesta:</span>
                      <strong className="text-amber-300">
                        {activeSelectedNoteObj.note.esSilencio
                          ? 'Silencio'
                          : midiToPitchInfo(
                              activeSelectedNoteObj.note.midiConcierto +
                                activeSelectedNoteObj.staff.semitonosTransposicion
                            ).noteNameEs}
                      </strong>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={() =>
                        updateSelectedNote({
                          midiConcierto: activeSelectedNoteObj.note.midiConcierto + 1,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center gap-1"
                    >
                      <ArrowUp className="w-3 h-3 text-sky-400" /> +1 Semitono
                    </button>
                    <button
                      onClick={() =>
                        updateSelectedNote({
                          midiConcierto: activeSelectedNoteObj.note.midiConcierto - 1,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center gap-1"
                    >
                      <ArrowDown className="w-3 h-3 text-sky-400" /> -1 Semitono
                    </button>
                    <button
                      onClick={() =>
                        updateSelectedNote({
                          puntillo: !activeSelectedNoteObj.note.puntillo,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 font-bold"
                    >
                      • Puntillo
                    </button>
                    <button
                      onClick={() =>
                        updateSelectedNote({
                          ligadura: !activeSelectedNoteObj.note.ligadura,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold"
                    >
                      ⌒ Ligadura
                    </button>
                    <button
                      onClick={() =>
                        updateSelectedNote({
                          tresillo: !activeSelectedNoteObj.note.tresillo,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-fuchsia-300 font-bold"
                    >
                      ⌐3¬ Tresillo
                    </button>
                  </div>
                  {/* DURACIÓN DE LA NOTA SELECCIONADA */}
                  <div className="p-2 rounded-lg bg-slate-900 border border-emerald-500/30 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 text-[10px] font-bold uppercase">
                        Duración de la nota
                      </span>
                      <span className="font-mono text-emerald-300 font-bold">
                        {DURACION_LABELS[activeSelectedNoteObj.note.duracion].nombre}
                        {activeSelectedNoteObj.note.puntillo ? ' •' : ''}
                        {activeSelectedNoteObj.note.tresillo ? ' 3' : ''} ·{' '}
                        {calculateEventDurationBeats(activeSelectedNoteObj.note)} pulso(s)
                      </span>
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                      {FIGURAS_ORDENADAS.map((fig) => (
                        <button
                          key={fig}
                          onClick={() => setSelectedNoteFigure(fig)}
                          title={`${DURACION_LABELS[fig].nombre} (${DURACION_LABELS[fig].fraccion})`}
                          className={`py-1.5 rounded-md border font-bold text-[13px] transition ${
                            activeSelectedNoteObj.note.duracion === fig
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                              : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          {DURACION_LABELS[fig].simbolo}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        onClick={() => nudgeSelectedNoteDuration(-1)}
                        className="py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold"
                      >
                        ⟵ Alargar
                      </button>
                      <button
                        onClick={() => nudgeSelectedNoteDuration(1)}
                        className="py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold"
                      >
                        Acortar ⟶
                      </button>
                    </div>
                    <label className="flex items-center gap-1.5 text-[10px] text-slate-400">
                      <input
                        type="checkbox"
                        checked={ajustarCompasAlCambiar}
                        onChange={(e) => setAjustarCompasAlCambiar(e.target.checked)}
                        className="accent-sky-500"
                      />
                      Reajustar el compás al cambiar la duración (evita solapamientos)
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}
          {/* TAB 2: BIBLIOTECA DE INSTRUMENTOS Y PENTAGRAMAS (Section 3 & Section 4) */}
          {sideTab === 'instrumentos' && (
            <div className="rounded-2xl bg-[#0A1628] border border-slate-800 p-4 space-y-4 text-xs">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                    Pentagramas en la Composición ({workingComp.pentagramas.length})
                  </span>
                  <button
                    onClick={() => setShowCustomInstModal(true)}
                    className="text-[11px] font-bold text-sky-400 hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    Instrumento Configurable
                  </button>
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {workingComp.pentagramas.map((st, idx) => (
                    <div
                      key={st.id}
                      className={`p-2.5 rounded-xl border transition ${
                        selectedStaffId === st.id
                          ? 'bg-sky-500/15 border-sky-400'
                          : 'bg-[#060D1A] border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div
                          onClick={() => setSelectedStaffId(st.id)}
                          className="cursor-pointer min-w-0 flex-1"
                        >
                          <div className="font-bold text-white truncate">{st.nombreMostrar}</div>
                          <div className="text-[10px] text-slate-400">
                            Clave: {st.clave.toUpperCase()} • Transp:{' '}
                            {st.semitonosTransposicion === 0
                              ? 'Concierto (0)'
                              : `+${st.semitonosTransposicion} st`}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {/* Clef selector */}
                          <select
                            value={st.clave}
                            onChange={(e) => {
                              const newClave = e.target.value as ClaveMusical;
                              commitCompositionChange({
                                ...workingComp,
                                pentagramas: workingComp.pentagramas.map((x) =>
                                  x.id === st.id ? { ...x, clave: newClave } : x
                                ),
                              });
                            }}
                            className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[10px] text-sky-300"
                            title="Cambiar clave del pentagrama"
                          >
                            <option value="sol">𝄞 Sol</option>
                            <option value="fa">𝄢 Fa</option>
                            <option value="do">𝄡 Do</option>
                            <option value="percusion">𝄥 Perc</option>
                          </select>
                          <button
                            onClick={() =>
                              commitCompositionChange({
                                ...workingComp,
                                pentagramas: workingComp.pentagramas.map((x) =>
                                  x.id === st.id ? { ...x, mute: !x.mute } : x
                                ),
                              })
                            }
                            className={`px-1.5 py-0.5 rounded font-mono font-bold text-[10px] ${
                              st.mute ? 'bg-rose-500 text-white' : 'bg-slate-800 text-slate-400'
                            }`}
                            title="Silenciar instrumento (Mute)"
                          >
                            M
                          </button>
                          <button
                            onClick={() =>
                              commitCompositionChange({
                                ...workingComp,
                                pentagramas: workingComp.pentagramas.map((x) =>
                                  x.id === st.id ? { ...x, solo: !x.solo } : x
                                ),
                              })
                            }
                            className={`px-1.5 py-0.5 rounded font-mono font-bold text-[10px] ${
                              st.solo
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                            title="Escuchar solo este instrumento (Solo)"
                          >
                            S
                          </button>
                          <button
                            onClick={() => {
                              setSelectedParticellaStaffId(st.id);
                              setScoreViewMode('particella');
                            }}
                            className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-sky-400"
                            title="Ver Particella individual de este instrumento"
                          >
                            <Eye className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleMoveInstrumentOrder(idx, -1)}
                            disabled={idx === 0}
                            className="p-1 rounded bg-slate-800 disabled:opacity-30 text-slate-300"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleMoveInstrumentOrder(idx, 1)}
                            disabled={idx === workingComp.pentagramas.length - 1}
                            className="p-1 rounded bg-slate-800 disabled:opacity-30 text-slate-300"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleRemoveInstrumentStaff(st.id)}
                            className="p-1 rounded bg-slate-800 hover:bg-rose-500/20 text-rose-400"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              {/* Add from Official Band Instrument Catalog */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                    Añadir Instrumento ({catalogoFiltrado.length}/{CATALOGO_INSTRUMENTOS_BANDA.length})
                  </span>
                  <span className="text-[10px] text-slate-500">Catálogo completo</span>
                </div>
                <div className="flex gap-1.5 mb-2">
                  <div className="relative flex-1">
                    <Search className="w-3 h-3 absolute left-2 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      value={busquedaInstrumento}
                      onChange={(e) => setBusquedaInstrumento(e.target.value)}
                      placeholder="Buscar: piano, zampoña, tuba…"
                      className="w-full pl-6 pr-2 py-1.5 rounded-lg bg-[#060D1A] border border-slate-700 text-white text-[11px] focus:outline-none focus:border-sky-400"
                    />
                  </div>
                  <select
                    value={familiaInstrumento}
                    onChange={(e) => setFamiliaInstrumento(e.target.value)}
                    className="px-1.5 py-1.5 rounded-lg bg-[#060D1A] border border-slate-700 text-sky-300 text-[10px] font-semibold max-w-[110px] focus:outline-none"
                  >
                    <option value="todas">Todas</option>
                    {familiasCatalogo.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                  {catalogoFiltrado.length === 0 && (
                    <div className="text-center text-slate-500 py-4">
                      Sin resultados. Prueba con otro nombre.
                    </div>
                  )}
                  {catalogoFiltrado.map((cat) => (
                    <div
                      key={cat.id}
                      className="p-2.5 rounded-xl bg-[#060D1A] border border-slate-800 hover:border-sky-500/40 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">{cat.nombre}</div>
                        <div className="text-[10px] text-slate-400">
                          {cat.familia} • {cat.tonalidadLabel} • Reg: {cat.registroTexto}
                        </div>
                      </div>
                      <button
                        onClick={() => handleAddInstrumentFromCatalog(cat)}
                        className="px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500 text-sky-300 hover:text-slate-950 font-bold shrink-0 transition"
                      >
                        + Añadir
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          {/* TAB 3: EDICIÓN DE COMPASES, TONALIDAD, TRANSPOSICIÓN Y REPETICIONES (Section 6) */}
          {sideTab === 'edicion' && (
            <div className="rounded-2xl bg-[#0A1628] border border-slate-800 p-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Indicación de Compás
                  </label>
                  <select
                    value={workingComp.indicacionCompas}
                    onChange={(e) =>
                      commitCompositionChange({
                        ...workingComp,
                        indicacionCompas: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white font-mono font-bold"
                  >
                    <option value="4/4">4/4 (Compasillo)</option>
                    <option value="2/4">2/4 (Marcha)</option>
                    <option value="3/4">3/4 (Vals / Himno)</option>
                    <option value="6/8">6/8 (Marcha 6/8)</option>
                    <option value="2/2">2/2 (Alla Breve)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Tonalidad de Concierto
                  </label>
                  <select
                    value={workingComp.tonalidadConcierto}
                    onChange={(e) =>
                      commitCompositionChange({
                        ...workingComp,
                        tonalidadConcierto: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-sky-300 font-bold"
                  >
                    {TONALIDADES_QUINTAS.map((k) => (
                      <option key={k.quintas} value={k.quintas}>
                        {k.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {/* Anacrusa / compás de inicio incompleto */}
              <div className="p-3 rounded-xl bg-[#060D1A] border border-amber-500/30 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-300 flex items-center gap-1.5">
                    <Gauge className="w-3.5 h-3.5" />
                    Anacrusa (primer compás incompleto)
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    Compás 1: {formatBeatsLabel(getMeasureCapacityBeats(workingComp, 1))} de{' '}
                    {formatBeatsLabel(getBeatsPerMeasure(workingComp.indicacionCompas))} pulsos
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[0, 0.5, 1, 1.5, 2, 3].map((v) => (
                    <button
                      key={v}
                      onClick={() =>
                        commitCompositionChange({
                          ...workingComp,
                          anacrusaPulsos: v === 0 ? 0 : v,
                        })
                      }
                      className={`px-2.5 py-1.5 rounded-lg border font-bold transition ${
                        (workingComp.anacrusaPulsos || 0) === v
                          ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {v === 0 ? 'Sin anacrusa' : `${formatBeatsLabel(v)} pulso${v === 1 ? '' : 's'}`}
                    </button>
                  ))}
                  <div className="flex items-center gap-1 ml-auto">
                    <span className="text-[10px] text-slate-400">Pulsos:</span>
                    <input
                      type="number"
                      min={0}
                      step={0.25}
                      max={getBeatsPerMeasure(workingComp.indicacionCompas)}
                      value={workingComp.anacrusaPulsos ?? 0}
                      onChange={(e) =>
                        commitCompositionChange({
                          ...workingComp,
                          anacrusaPulsos: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-14 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-center font-mono text-white"
                    />
                  </div>
                </div>
                <p className="text-[10px] text-slate-500 leading-snug">
                  Si la obra arranca a contratiempo (por ejemplo una entrada de 1 pulso antes del
                  compás fuerte), indica aquí cuántos pulsos ocupa el primer compás: el editor no
                  permitirá escribir más de los que quepan y la reproducción de audio respetará ese
                  silencio inicial.
                </p>
              </div>
              {/* Capacidad de todos los compases (control de desbordes) */}
              <div className="p-3 rounded-xl bg-[#060D1A] border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-300">Ocupación de cada compás</span>
                  <label className="flex items-center gap-1.5 text-[10px] text-slate-400">
                    <input
                      type="checkbox"
                      checked={autoAjustarFigura}
                      onChange={(e) => setAutoAjustarFigura(e.target.checked)}
                      className="accent-sky-500"
                    />
                    Ajustar figura automáticamente
                  </label>
                </div>
                <div className="flex flex-wrap gap-1">
                  {workingComp.compases.map((c) => {
                    const cap = getMeasureCapacityBeats(workingComp, c.numero);
                    const used = Math.max(
                      ...workingComp.pentagramas.map((st) =>
                        getUsedBeats(st.notasPorCompas[c.numero])
                      ),
                      0
                    );
                    const over = used > cap + 0.001;
                    const full = Math.abs(used - cap) < 0.001;
                    return (
                      <button
                        key={c.numero}
                        onClick={() => {
                          setSelectedMeasureNum(c.numero);
                          setSelectedMeasureRangeEnd(c.numero);
                        }}
                        title={`Compás #${c.numero}: ${formatBeatsLabel(used)} / ${formatBeatsLabel(cap)} pulsos`}
                        className={`px-1.5 py-1 rounded text-[10px] font-mono font-bold border transition ${
                          over
                            ? 'bg-rose-500/20 border-rose-400 text-rose-300'
                            : full
                            ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                            : 'bg-slate-800 border-slate-700 text-slate-400'
                        }`}
                      >
                        {c.numero}: {formatBeatsLabel(used)}/{formatBeatsLabel(cap)}
                      </button>
                    );
                  })}
                </div>
              </div>
              {/* Measure Selection & Operations */}
              <div className="p-3 rounded-xl bg-[#060D1A] border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sky-400">
                    Selección de Compases: #{selectedMeasureNum} a #{selectedMeasureRangeEnd}
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-400">Hasta:</span>
                    <input
                      type="number"
                      min={1}
                      max={workingComp.compases.length}
                      value={selectedMeasureRangeEnd}
                      onChange={(e) => setSelectedMeasureRangeEnd(Number(e.target.value) || 1)}
                      className="w-12 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-center font-mono text-white"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => handleInsertMeasure(true)}
                    className="py-2 px-2.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 font-bold flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Insertar Compás
                  </button>
                  <button
                    onClick={handleDeleteMeasure}
                    className="py-2 px-2.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-bold flex items-center justify-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Eliminar Compás
                  </button>
                  <button
                    onClick={handleCopyMeasures}
                    className="py-2 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center justify-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5 text-sky-400" /> Copiar Compases
                  </button>
                  <button
                    onClick={handlePasteMeasures}
                    className="py-2 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center justify-center gap-1"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5 text-emerald-400" /> Pegar Compases
                  </button>
                </div>
                <button
                  onClick={handleDuplicateSection}
                  className="w-full py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 font-bold"
                >
                  Duplicar Sección Musical Seleccionada
                </button>
              </div>
              {/* Barlines, Repeats, 1st/2nd Endings, D.C., D.S. & Coda */}
              <div className="p-3 rounded-xl bg-[#060D1A] border border-slate-800 space-y-2.5">
                <span className="font-bold text-slate-300 block">
                  Barras, Repeticiones y Casillas (Compás #{selectedMeasureNum}):
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Barra Final</label>
                    <select
                      value={
                        workingComp.compases[selectedMeasureNum - 1]?.barraFin || 'simple'
                      }
                      onChange={(e) => {
                        const val = e.target.value as BarraCompasTipo;
                        commitCompositionChange({
                          ...workingComp,
                          compases: workingComp.compases.map((c) =>
                            c.numero === selectedMeasureNum ? { ...c, barraFin: val } : c
                          ),
                        });
                      }}
                      className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                    >
                      <option value="simple">Barra Simple (|)</option>
                      <option value="doble">Doble Barra (||)</option>
                      <option value="final">Barra Final (|])</option>
                      <option value="repeticion_fin">Fin Repetición (:|)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">
                      Casilla / D.C. / Coda
                    </label>
                    <select
                      value={
                        workingComp.compases[selectedMeasureNum - 1]?.navegacion || 'ninguno'
                      }
                      onChange={(e) => {
                        const val = e.target.value as NavegacionMarcador;
                        commitCompositionChange({
                          ...workingComp,
                          compases: workingComp.compases.map((c) =>
                            c.numero === selectedMeasureNum ? { ...c, navegacion: val } : c
                          ),
                        });
                      }}
                      className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-amber-300 font-bold"
                    >
                      <option value="ninguno">— Sin marcador —</option>
                      <option value="casilla_1">┌ 1.ª Casilla ┐</option>
                      <option value="casilla_2">┌ 2.ª Casilla ┐</option>
                      <option value="dc_al_fine">D.C. al Fine</option>
                      <option value="ds_al_coda">D.S. al Coda</option>
                      <option value="coda">⊕ Coda</option>
                      <option value="segno">𝄋 Segno</option>
                      <option value="fine">Fine</option>
                    </select>
                  </div>
                </div>
              </div>
              {/* Transpose Fragment / Full Score */}
              <div className="p-3 rounded-xl bg-[#060D1A] border border-slate-800 space-y-2">
                <span className="font-bold text-slate-300 block">
                  Transponer Notas y Fragmentos Musicales:
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => handleTransposeFragmentOrScore(1, true)}
                    className="py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold"
                  >
                    Compás Sel. +1 Semitono
                  </button>
                  <button
                    onClick={() => handleTransposeFragmentOrScore(-1, true)}
                    className="py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold"
                  >
                    Compás Sel. -1 Semitono
                  </button>
                  <button
                    onClick={() => handleTransposeFragmentOrScore(12, false)}
                    className="py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 font-semibold"
                  >
                    Toda la Obra +1 Octava
                  </button>
                  <button
                    onClick={() => handleTransposeFragmentOrScore(-12, false)}
                    className="py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 font-semibold"
                  >
                    Toda la Obra -1 Octava
                  </button>
                </div>
              </div>
              {/* Staff vertical spacing */}
              <div className="p-3 rounded-xl bg-[#060D1A] border border-slate-800">
                <div className="flex justify-between mb-1">
                  <span className="font-bold text-slate-300">
                    Espaciado Vertical entre Pentagramas:
                  </span>
                  <span className="font-mono text-sky-400">{staffSpacing}px</span>
                </div>
                <input
                  type="range"
                  min={110}
                  max={190}
                  value={staffSpacing}
                  onChange={(e) => setStaffSpacing(Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </div>
            </div>
          )}
          {/* TAB 4: BIBLIOTECA Y ADMINISTRACIÓN DE PARTITURAS (Section 7) */}
          {sideTab === 'biblioteca' && (
            <div className="rounded-2xl bg-[#0A1628] border border-slate-800 p-4 space-y-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                  Biblioteca de Composiciones ({composicionesList.length})
                </span>
                <button
                  onClick={() => setShowNewCompModal(true)}
                  className="px-2.5 py-1 rounded-lg bg-sky-500 text-slate-950 font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Crear
                </button>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por título, género, carpeta..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                />
              </div>
              <select
                value={filterFolder}
                onChange={(e) => setFilterFolder(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl bg-[#060D1A] border border-slate-700 text-slate-200"
              >
                <option value="todas">📁 Todas las Carpetas</option>
                {uniqueFolders.map((f) => (
                  <option key={f} value={f}>
                    📁 {f}
                  </option>
                ))}
              </select>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {filteredLibrary.map((comp) => {
                  const isCurrent = comp.id === workingComp.id;
                  return (
                    <div
                      key={comp.id}
                      onClick={() => handleSelectComposition(comp.id)}
                      className={`cursor-pointer p-3 rounded-xl border transition ${
                        isCurrent
                          ? 'bg-sky-500/15 border-sky-400'
                          : 'bg-[#060D1A] border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-extrabold text-white">{comp.titulo}</div>
                          <div className="text-[10px] text-sky-400">
                            {comp.genero} • {comp.dificultad}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            📁 {comp.carpeta} • {comp.pentagramas.length} instr. • {comp.compases.length} compases
                          </div>
                        </div>
                        <div
                          className="flex items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={() => {
                              const copy = duplicateComposicion(comp.id);
                              if (copy) handleSelectComposition(copy.id);
                            }}
                            title="Duplicar composición"
                            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-400"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => setConfirmDeleteCompId(comp.id)}
                            title="Eliminar partitura"
                            className="p-1.5 rounded bg-slate-800 hover:bg-rose-500/20 text-rose-400"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {/* Editable Metadata of Current Composition */}
              <div className="pt-3 border-t border-slate-800 space-y-2">
                <span className="text-[11px] font-bold text-slate-300 block">
                  Metadatos de la Partitura Activa:
                </span>
                <input
                  type="text"
                  value={workingComp.titulo}
                  onChange={(e) =>
                    commitCompositionChange({ ...workingComp, titulo: e.target.value })
                  }
                  placeholder="Título"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#060D1A] border border-slate-700 text-white font-bold"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={workingComp.compositor}
                    onChange={(e) =>
                      commitCompositionChange({ ...workingComp, compositor: e.target.value })
                    }
                    placeholder="Compositor"
                    className="px-2.5 py-1.5 rounded-lg bg-[#060D1A] border border-slate-700 text-white"
                  />
                  <input
                    type="text"
                    value={workingComp.arreglista}
                    onChange={(e) =>
                      commitCompositionChange({ ...workingComp, arreglista: e.target.value })
                    }
                    placeholder="Arreglista"
                    className="px-2.5 py-1.5 rounded-lg bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
        )}
        {/* ===================================================================
            ÁREA CENTRAL: LIENZO DE PARTITURA TRADICIONAL (PENTAGRAMAS Y COMPASES)
           =================================================================== */}
        <div className={`${showToolsPanel ? 'xl:col-span-8' : 'xl:col-span-12'} flex flex-col gap-3 min-w-0`}>
          <div className="rounded-2xl bg-[#0A1628] border border-slate-800 p-3 sm:p-4 shadow-2xl min-w-0">
            {/* Sheet Paper Container */}
            <div className="rounded-xl bg-[#FDFBF7] text-slate-900 p-5 border-2 border-slate-300 shadow-inner overflow-x-auto">
              {/* Sheet Header (Title, Subtitle, Composer, Arranger, Transposition State) */}
              <div className="text-center border-b-2 border-slate-800 pb-3 mb-4 min-w-[780px]">
                <div className="flex items-center justify-between text-[11px] font-sans font-bold uppercase tracking-widest text-sky-800">
                  <span>
                    {db.bandas.find((b) => b.id === workingComp.bandaId)?.nombre ||
                      'Banda Estudiantil'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-sky-100 border border-sky-300 text-sky-900">
                    {isTransposedView
                      ? 'PARTITURA TRANSPUESTA POR INSTRUMENTO'
                      : 'PARTITURA EN TONO DE CONCIERTO (DO)'}
                  </span>
                  <span>
                    {scoreViewMode === 'particella'
                      ? `PARTICELLA: ${visibleStaves[0]?.nombreMostrar}`
                      : `SCORE GENERAL (${workingComp.pentagramas.length} PENTAGRAMAS)`}
                  </span>
                </div>
                <h2 className="text-2xl font-serif font-bold text-slate-950 mt-1">
                  {workingComp.titulo}
                </h2>
                <p className="text-xs font-serif italic text-slate-600">
                  {workingComp.subtitulo} — ({workingComp.genero} • {workingComp.dificultad})
                </p>
                <div className="flex items-center justify-between text-xs font-serif text-slate-800 mt-2">
                  <span>
                    <strong>Tempo:</strong> ♩ = {workingComp.bpm} BPM • Compás{' '}
                    <strong>{workingComp.indicacionCompas}</strong>
                  </span>
                  <span>
                    <strong>Compositor:</strong> {workingComp.compositor} |{' '}
                    <strong>Arr.:</strong> {workingComp.arreglista}
                  </span>
                </div>
              </div>
              {/* Interactive SVG Music Notation Canvas */}
              <svg
                ref={scoreSvgRef}
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                className="w-full h-auto min-w-[820px] select-none"
              >
                {/* Render Each Instrument Staff */}
                {visibleStaves.map((staff, staffIdx) => {
                  const baseY = 58 + staffIdx * staffSpacing;
                  // 5 staff lines: y = baseY + 0, 11, 22, 33, 44 (bottom line is baseY + 44)
                  const bottomLineY = baseY + 44;
                  const halfStepPx = 5.5; // 11px between lines -> 5.5px per diatonic step
                  const effectiveFifths = isTransposedView
                    ? transposeKeySignatureFifths(
                        workingComp.tonalidadConcierto,
                        staff.semitonosTransposicion
                      )
                    : workingComp.tonalidadConcierto;
                  const preferFlats = effectiveFifths <= 0;
                  return (
                    <g key={staff.id}>
                      {/* Instrument Name & Transposition Badge on Left Margin */}
                      <rect
                        x={6}
                        y={baseY - 4}
                        width={136}
                        height={52}
                        rx={6}
                        fill={selectedStaffId === staff.id ? '#E0F2FE' : '#F1F5F9'}
                        stroke={selectedStaffId === staff.id ? '#0284C7' : '#CBD5E1'}
                        strokeWidth={1.5}
                        className="cursor-pointer"
                        onClick={() => setSelectedStaffId(staff.id)}
                      />
                      <text
                        x={14}
                        y={baseY + 16}
                        fontSize="12"
                        fontWeight="bold"
                        fontFamily="sans-serif"
                        fill="#0f172a"
                      >
                        {staff.nombreMostrar.slice(0, 18)}
                      </text>
                      <text
                        x={14}
                        y={baseY + 33}
                        fontSize="10"
                        fontFamily="sans-serif"
                        fill="#0369a1"
                      >
                        {staff.esPercusion
                          ? 'Percusión de Marcha'
                          : isTransposedView && staff.semitonosTransposicion !== 0
                          ? `Transp: +${staff.semitonosTransposicion} st (${effectiveFifths >= 0 ? `${effectiveFifths}♯` :`${Math.abs(effectiveFifths)}♭`})`
                          : `Concierto (${effectiveFifths >= 0 ? `${effectiveFifths}♯` : `${Math.abs(effectiveFifths)}♭`})`}
                      </text>
                      {/* 5 Horizontal Lines of the Staff */}
                      {[0, 1, 2, 3, 4].map((lineIdx) => (
                        <line
                          key={lineIdx}
                          x1={150}
                          y1={baseY + lineIdx * 11}
                          x2={leftMarginWidth + totalMeasures * measureWidth}
                          y2={baseY + lineIdx * 11}
                          stroke="#1e293b"
                          strokeWidth={1.25}
                        />
                      ))}
                      {/* Clef Symbol */}
                      {staff.clave === 'sol' && (
                        <text x={154} y={baseY + 38} fontSize="42" fontFamily="serif" fill="#0f172a">
                          𝄞
                        </text>
                      )}
                      {staff.clave === 'fa' && (
                        <text x={154} y={baseY + 32} fontSize="34" fontFamily="serif" fill="#0f172a">
                          𝄢
                        </text>
                      )}
                      {staff.clave === 'do' && (
                        <text x={154} y={baseY + 35} fontSize="34" fontFamily="serif" fill="#0f172a">
                          𝄡
                        </text>
                      )}
                      {staff.clave === 'percusion' && (
                        <g>
                          <rect x={158} y={baseY + 11} width={4} height={22} fill="#0f172a" />
                          <rect x={165} y={baseY + 11} width={4} height={22} fill="#0f172a" />
                        </g>
                      )}
                      {/* Key Signature Accidentals (Armadura de Clave) */}
                      {!staff.esPercusion && effectiveFifths !== 0 && (
                        <text
                          x={178}
                          y={baseY + 24}
                          fontSize="13"
                          fontWeight="bold"
                          fontFamily="serif"
                          fill="#0284C7"
                        >
                          {effectiveFifths > 0
                            ? '♯'.repeat(Math.min(4, effectiveFifths))
                            : '♭'.repeat(Math.min(4, Math.abs(effectiveFifths)))}
                        </text>
                      )}
                      {/* Time Signature */}
                      <text
                        x={198}
                        y={baseY + 19}
                        fontSize="18"
                        fontWeight="bold"
                        fontFamily="serif"
                        fill="#0f172a"
                      >
                        {workingComp.indicacionCompas.split('/')[0] || '4'}
                      </text>
                      <text
                        x={198}
                        y={baseY + 39}
                        fontSize="18"
                        fontWeight="bold"
                        fontFamily="serif"
                        fill="#0f172a"
                      >
                        {workingComp.indicacionCompas.split('/')[1] || '4'}
                      </text>
                      {/* Render Measures Synchronized Horizontally */}
                      {workingComp.compases.map((compas, mIdx) => {
                        const mNum = compas.numero;
                        const mx = leftMarginWidth + mIdx * measureWidth;
                        const isMeasureSelected =
                          mNum >= Math.min(selectedMeasureNum, selectedMeasureRangeEnd) &&
                          mNum <= Math.max(selectedMeasureNum, selectedMeasureRangeEnd);
                        const isMeasurePlaying = isPlaying && playingMeasureNum === mNum;
                        const notesInMeasure = staff.notasPorCompas[mNum] || [];
                        return (
                          <g key={`m-${staff.id}-${mNum}`}>
                            {/* Highlight Selected or Playing Measure */}
                            {(isMeasureSelected || isMeasurePlaying) && (
                              <rect
                                x={mx}
                                y={baseY - 14}
                                width={measureWidth}
                                height={72}
                                fill={
                                  isMeasurePlaying
                                    ? 'rgba(14, 165, 233, 0.16)'
                                    : 'rgba(2, 132, 199, 0.06)'
                                }
                              />
                            )}
                            {/* Measure Number & Navigation Markers on Top Staff */}
                            {staffIdx === 0 && (
                              <g>
                                <text
                                  x={mx + 6}
                                  y={baseY - 18}
                                  fontSize="10"
                                  fontWeight="bold"
                                  fontFamily="monospace"
                                  fill="#475569"
                                >
                                  c.{mNum}
                                </text>
                                {(() => {
                                  const cap = getMeasureCapacityBeats(workingComp, mNum);
                                  const used = getUsedBeats(notesInMeasure);
                                  const over = used > cap + 0.001;
                                  const full = Math.abs(used - cap) < 0.001;
                                  return (
                                    <text
                                      x={mx + measureWidth - 56}
                                      y={baseY - 18}
                                      fontSize="9"
                                      fontWeight="bold"
                                      fontFamily="monospace"
                                      fill={over ? '#dc2626' : full ? '#059669' : '#94a3b8'}
                                    >
                                      {over
                                        ? `${formatBeatsLabel(used)}/${formatBeatsLabel(cap)} !`
                                        : full
                                        ? '✓'
                                        : `${formatBeatsLabel(used)}/${formatBeatsLabel(cap)}`}
                                    </text>
                                  );
                                })()}
                                {compas.textoExpresion && (
                                  <text
                                    x={mx + 34}
                                    y={baseY - 18}
                                    fontSize="11"
                                    fontWeight="bold"
                                    fontStyle="italic"
                                    fontFamily="serif"
                                    fill="#0f172a"
                                  >
                                    {compas.textoExpresion}
                                  </text>
                                )}
                                {/* 1st / 2nd Ending Volta Brackets & D.C. / Coda */}
                                {compas.navegacion && compas.navegacion !== 'ninguno' && (
                                  <g>
                                    {(compas.navegacion === 'casilla_1' ||
                                      compas.navegacion === 'casilla_2') && (
                                      <g>
                                        <path
                                          d={`M ${mx + 2} ${baseY - 8} L ${mx + 2} ${baseY - 22} L ${
                                            mx + measureWidth - 4
                                          } ${baseY - 22}`}
                                          fill="none"
                                          stroke="#0f172a"
                                          strokeWidth={1.6}
                                        />
                                        <text
                                          x={mx + 8}
                                          y={baseY - 10}
                                          fontSize="10"
                                          fontWeight="bold"
                                          fill="#0f172a"
                                        >
                                          {compas.navegacion === 'casilla_1' ? '1.' : '2.'}
                                        </text>
                                      </g>
                                    )}
                                    {compas.navegacion === 'dc_al_fine' && (
                                      <text
                                        x={mx + measureWidth - 65}
                                        y={baseY - 12}
                                        fontSize="11"
                                        fontWeight="bold"
                                        fontStyle="italic"
                                        fill="#b91c1c"
                                      >
                                        D.C. al Fine
                                      </text>
                                    )}
                                    {compas.navegacion === 'ds_al_coda' && (
                                      <text
                                        x={mx + measureWidth - 65}
                                        y={baseY - 12}
                                        fontSize="11"
                                        fontWeight="bold"
                                        fontStyle="italic"
                                        fill="#b91c1c"
                                      >
                                        D.S. al Coda
                                      </text>
                                    )}
                                    {compas.navegacion === 'coda' && (
                                      <text
                                        x={mx + 14}
                                        y={baseY - 12}
                                        fontSize="13"
                                        fontWeight="bold"
                                        fill="#b91c1c"
                                      >
                                        ⊕ Coda
                                      </text>
                                    )}
                                    {compas.navegacion === 'fine' && (
                                      <text
                                        x={mx + measureWidth - 36}
                                        y={baseY - 12}
                                        fontSize="11"
                                        fontWeight="bold"
                                        fontStyle="italic"
                                        fill="#0f172a"
                                      >
                                        Fine
                                      </text>
                                    )}
                                  </g>
                                )}
                              </g>
                            )}
                            {/* Interactive Click Hitbox for Placing Notes in this Measure */}
                            <rect
                              x={mx}
                              y={baseY - 22}
                              width={measureWidth}
                              height={88}
                              fill="transparent"
                              className="cursor-crosshair"
                              onMouseMove={(e) => {
                                const svgEl = scoreSvgRef.current;
                                if (!svgEl) return;
                                const pt = svgEl.createSVGPoint();
                                pt.x = e.clientX;
                                pt.y = e.clientY;
                                const ctm = svgEl.getScreenCTM();
                                if (!ctm) return;
                                const transformed = pt.matrixTransform(ctm.inverse());
                                const rawStep = Math.round(
                                  (bottomLineY - transformed.y) / halfStepPx
                                );
                                const clampedStep = Math.max(-4, Math.min(12, rawStep));
                                const relX = Math.max(
                                  0,
                                  Math.min(1, (transformed.x - (mx + 18)) / (measureWidth - 36))
                                );
                                const snapBeat =
                                  Math.round(relX * beatsPerMeasure * 2) / 2;
                                setHoverInfo({
                                  staffId: staff.id,
                                  measureNum: mNum,
                                  staffStep: clampedStep,
                                  beat: snapBeat,
                                });
                              }}
                              onMouseLeave={() => setHoverInfo(null)}
                              onClick={() => {
                                const step =
                                  hoverInfo &&
                                  hoverInfo.staffId === staff.id &&
                                  hoverInfo.measureNum === mNum
                                    ? hoverInfo.staffStep
                                    : 4;
                                const beat =
                                  hoverInfo &&
                                  hoverInfo.staffId === staff.id &&
                                  hoverInfo.measureNum === mNum
                                    ? hoverInfo.beat
                                    : 0;
                                handleStaffMeasureClick(staff, mNum, step, beat);
                              }}
                            />
                            {/* Ghost Hover Preview Note */}
                            {hoverInfo &&
                              hoverInfo.staffId === staff.id &&
                              hoverInfo.measureNum === mNum &&
                              inputMode !== 'seleccionar' && (
                                <g opacity={0.45} className="pointer-events-none">
                                  <ellipse
                                    cx={
                                      mx +
                                      26 +
                                      (hoverInfo.beat / Math.max(1, beatsPerMeasure)) *
                                        (measureWidth - 52)
                                    }
                                    cy={bottomLineY - hoverInfo.staffStep * halfStepPx}
                                    rx={7}
                                    ry={5}
                                    fill="#0284C7"
                                  />
                                </g>
                              )}
                            {/* Render Notes and Rests inside this Measure */}
                            {notesInMeasure.map((ev, nIdx) => {
                              const nx =
                                mx +
                                28 +
                                (ev.pulsoInicio / Math.max(1, beatsPerMeasure)) *
                                  (measureWidth - 52);
                              const writtenMidi =
                                isTransposedView && !staff.esPercusion
                                  ? ev.midiConcierto + staff.semitonosTransposicion
                                  : ev.midiConcierto;
                              const staffStep = getStaffStepForMidi(                                writtenMidi,                                staff.clave,                                preferFlats                              );
                              const ny = ev.esSilencio
                                ? baseY + 22
                                : bottomLineY - staffStep * halfStepPx;
                              const isNoteSelected = selectedNoteId === ev.id;
                              const stemUp = staffStep < 4;
                              const isHollow =
                                ev.duracion === 'redonda' || ev.duracion === 'blanca';
                              const hasStem = ev.duracion !== 'redonda';
                              const flagCount =
                                ev.duracion === 'corchea'
                                  ? 1
                                  : ev.duracion === 'semicorchea'
                                  ? 2
                                  : ev.duracion === 'fusa'
                                  ? 3
                                  : ev.duracion === 'semifusa'
                                  ? 4
                                  : 0;
                              const pitchInfo = midiToPitchInfo(writtenMidi, preferFlats);
                              const nextNote = notesInMeasure[nIdx + 1];
                              return (
                                <g
                                  key={ev.id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedStaffId(staff.id);
                                    setSelectedMeasureNum(mNum);
                                    setSelectedNoteId(ev.id);
                                    if (!ev.esSilencio) {
                                      scoreAudioPlayer.triggerInstrumentNote(
                                        ev.midiConcierto,
                                        staff.timbre,
                                        0.35,
                                        0.18
                                      );
                                    }
                                  }}
                                  className="cursor-pointer"
                                >
                                  {/* Selection Halo */}
                                  {isNoteSelected && (
                                    <circle
                                      cx={nx}
                                      cy={ny}
                                      r={14}
                                      fill="rgba(14, 165, 233, 0.18)"
                                      stroke="#0284C7"
                                      strokeWidth={1.8}
                                      strokeDasharray="3 2"
                                    />
                                  )}
                                  {ev.esSilencio ? (
                                    /* REST SYMBOL */
                                    <g>
                                      {ev.duracion === 'redonda' && (
                                        <rect
                                          x={nx - 7}
                                          y={baseY + 11}
                                          width={14}
                                          height={6}
                                          fill="#0f172a"
                                        />
                                      )}
                                      {ev.duracion === 'blanca' && (
                                        <rect
                                          x={nx - 7}
                                          y={baseY + 16}
                                          width={14}
                                          height={6}
                                          fill="#0f172a"
                                        />
                                      )}
                                      {ev.duracion !== 'redonda' && ev.duracion !== 'blanca' && (
                                        <text
                                          x={nx}
                                          y={baseY + 30}
                                          textAnchor="middle"
                                          fontSize="24"
                                          fontFamily="serif"
                                          fill="#0f172a"
                                        >
                                          𝅘𝅥
                                        </text>
                                      )}
                                    </g>
                                  ) : (
                                    /* MUSICAL NOTE WITH LEDGER LINES, STEM, FLAGS, DOTS, TIES, ACCIDENTALS */
                                    <g>
                                      {/* Ledger Lines (Líneas Adicionales) below bottom line (step <= -2) */}
                                      {staffStep <= -2 &&
                                        Array.from({
                                          length: Math.floor(Math.abs(staffStep) / 2),
                                        }).map((_, lIdx) => {
                                          const ly = bottomLineY + (lIdx + 1) * 11;
                                          return (
                                            <line
                                              key={`ll-low-${lIdx}`}
                                              x1={nx - 12}
                                              y1={ly}
                                              x2={nx + 12}
                                              y2={ly}
                                              stroke="#0f172a"
                                              strokeWidth={1.5}
                                            />
                                          );
                                        })}
                                      {/* Ledger Lines above top line (step >= 10) */}
                                      {staffStep >= 10 &&
                                        Array.from({
                                          length: Math.floor((staffStep - 8) / 2),
                                        }).map((_, lIdx) => {
                                          const ly = baseY - (lIdx + 1) * 11;
                                          return (
                                            <line
                                              key={`ll-high-${lIdx}`}
                                              x1={nx - 12}
                                              y1={ly}
                                              x2={nx + 12}
                                              y2={ly}
                                              stroke="#0f172a"
                                              strokeWidth={1.5}
                                            />
                                          );
                                        })}
                                      {/* Accidental Symbol (♯, ♭, ♮) */}
                                      {(ev.alteracionExplicita &&
                                        ev.alteracionExplicita !== 'ninguna') ||
                                      pitchInfo.accidental !== 'ninguna' ? (
                                        <text
                                          x={nx - 15}
                                          y={ny + 5}
                                          fontSize="15"
                                          fontWeight="bold"
                                          fontFamily="serif"
                                          fill="#0f172a"
                                        >
                                          {ev.alteracionExplicita === 'becuadro'
                                            ? '♮'
                                            : ev.alteracionExplicita === 'sostenido' ||
                                              pitchInfo.accidental === 'sostenido'
                                            ? '♯'
                                            : '♭'}
                                        </text>
                                      ) : null}
                                      {/* Notehead (Percussion X-head or Traditional Oval) */}
                                      {staff.esPercusion && ev.midiConcierto >= 63 ? (
                                        <g stroke={isNoteSelected ? '#0284C7' : '#0f172a'} strokeWidth={2.2}>
                                          <line x1={nx - 6} y1={ny - 5} x2={nx + 6} y2={ny + 5} />
                                          <line x1={nx - 6} y1={ny + 5} x2={nx + 6} y2={ny - 5} />
                                        </g>
                                      ) : (
                                        <ellipse
                                          cx={nx}
                                          cy={ny}
                                          rx={7.2}
                                          ry={5.2}
                                          transform={`rotate(-18 ${nx} ${ny})`}
                                          fill={
                                            isHollow
                                              ? '#FDFBF7'
                                              : isNoteSelected
                                              ? '#0284C7'
                                              : '#0f172a'
                                          }
                                          stroke={isNoteSelected ? '#0284C7' : '#0f172a'}
                                          strokeWidth={2}
                                        />
                                      )}
                                      {/* Stem (Plica) */}
                                      {hasStem && (
                                        <line
                                          x1={stemUp ? nx + 6.5 : nx - 6.5}
                                          y1={ny}
                                          x2={stemUp ? nx + 6.5 : nx - 6.5}
                                          y2={stemUp ? ny - 34 : ny + 34}
                                          stroke={isNoteSelected ? '#0284C7' : '#0f172a'}
                                          strokeWidth={1.8}
                                        />
                                      )}
                                      {/* Flags for 8th, 16th, 32nd, 64th notes */}
                                      {hasStem &&
                                        Array.from({ length: flagCount }).map((_, fIdx) => {
                                          const sx = stemUp ? nx + 6.5 : nx - 6.5;
                                          const sy = stemUp
                                            ? ny - 34 + fIdx * 6.5
                                            : ny + 34 - fIdx * 6.5;
                                          const dir = stemUp ? 1 : -1;
                                          return (
                                            <path
                                              key={`flg-${fIdx}`}
                                              d={`M ${sx} ${sy} Q ${sx + 10} ${sy + 4 * dir} ${
                                                sx + 9
                                              } ${sy + 11 * dir}`}
                                              fill="none"
                                              stroke={isNoteSelected ? '#0284C7' : '#0f172a'}
                                              strokeWidth={2}
                                            />
                                          );
                                        })}
                                      {/* Augmentation Dot (Puntillo) */}
                                      {ev.puntillo && (
                                        <circle
                                          cx={nx + 12}
                                          cy={ny - 2}
                                          r={2.3}
                                          fill="#0f172a"
                                        />
                                      )}
                                      {/* Tie / Slur (Ligadura) */}
                                      {ev.ligadura && (
                                        <path
                                          d={`M ${nx + 6} ${ny + 7} Q ${nx + 26} ${ny + 18} ${
                                            nextNote
                                              ? mx +
                                                28 +
                                                (nextNote.pulsoInicio /
                                                  Math.max(1, beatsPerMeasure)) *
                                                  (measureWidth - 52)
                                              : nx + 44
                                          } ${ny + 7}`}
                                          fill="none"
                                          stroke="#0284C7"
                                          strokeWidth={1.8}
                                        />
                                      )}
                                      {/* Triplet Bracket (Tresillo) */}
                                      {ev.tresillo && (
                                        <text
                                          x={nx}
                                          y={stemUp ? ny - 39 : ny + 45}
                                          textAnchor="middle"
                                          fontSize="10"
                                          fontWeight="bold"
                                          fontStyle="italic"
                                          fill="#0f172a"
                                        >
                                          ┌ 3 ┐
                                        </text>
                                      )}
                                      {/* Articulation Symbol */}
                                      {ev.articulacion && ev.articulacion !== 'ninguna' && (
                                        <text
                                          x={nx}
                                          y={stemUp ? ny + 16 : ny - 12}
                                          textAnchor="middle"
                                          fontSize="13"
                                          fontWeight="bold"
                                          fill="#0f172a"
                                        >
                                          {
                                            ARTICULACIONES_ORDEN.find(
                                              (a) => a.id === ev.articulacion
                                            )?.sym
                                          }
                                        </text>
                                      )}
                                      {/* Dynamic Marking under staff */}
                                      {ev.dinamica && (
                                        <text
                                          x={nx}
                                          y={bottomLineY + 22}
                                          textAnchor="middle"
                                          fontSize="13"
                                          fontWeight="bold"
                                          fontStyle="italic"
                                          fontFamily="serif"
                                          fill="#991b1b"
                                        >
                                          {ev.dinamica}
                                        </text>
                                      )}
                                    </g>
                                  )}
                                </g>
                              );
                            })}
                            {/* Start Repeat Barline */}
                            {compas.barraInicio === 'repeticion_inicio' && (
                              <g>
                                <line
                                  x1={mx}
                                  y1={baseY}
                                  x2={mx}
                                  y2={bottomLineY}
                                  stroke="#0f172a"
                                  strokeWidth={3.5}
                                />
                                <line
                                  x1={mx + 5}
                                  y1={baseY}
                                  x2={mx + 5}
                                  y2={bottomLineY}
                                  stroke="#0f172a"
                                  strokeWidth={1.2}
                                />
                                <circle cx={mx + 10} cy={baseY + 16} r={2.2} fill="#0f172a" />
                                <circle cx={mx + 10} cy={baseY + 28} r={2.2} fill="#0f172a" />
                              </g>
                            )}
                            {/* End Barline (Simple, Double, Final, Repeat End) */}
                            {(() => {
                              const bx = mx + measureWidth;
                              const bType = compas.barraFin || 'simple';
                              return (
                                <g>
                                  {bType === 'simple' && (
                                    <line
                                      x1={bx}
                                      y1={baseY}
                                      x2={bx}
                                      y2={bottomLineY}
                                      stroke="#0f172a"
                                      strokeWidth={1.5}
                                    />
                                  )}
                                  {bType === 'doble' && (
                                    <g>
                                      <line
                                        x1={bx - 4}
                                        y1={baseY}
                                        x2={bx - 4}
                                        y2={bottomLineY}
                                        stroke="#0f172a"
                                        strokeWidth={1.4}
                                      />
                                      <line
                                        x1={bx}
                                        y1={baseY}
                                        x2={bx}
                                        y2={bottomLineY}
                                        stroke="#0f172a"
                                        strokeWidth={1.4}
                                      />
                                    </g>
                                  )}
                                  {bType === 'final' && (
                                    <g>
                                      <line
                                        x1={bx - 5}
                                        y1={baseY}
                                        x2={bx - 5}
                                        y2={bottomLineY}
                                        stroke="#0f172a"
                                        strokeWidth={1.4}
                                      />
                                      <line
                                        x1={bx}
                                        y1={baseY}
                                        x2={bx}
                                        y2={bottomLineY}
                                        stroke="#0f172a"
                                        strokeWidth={4}
                                      />
                                    </g>
                                  )}
                                  {bType === 'repeticion_fin' && (
                                    <g>
                                      <circle cx={bx - 10} cy={baseY + 16} r={2.2} fill="#0f172a" />
                                      <circle cx={bx - 10} cy={baseY + 28} r={2.2} fill="#0f172a" />
                                      <line
                                        x1={bx - 5}
                                        y1={baseY}
                                        x2={bx - 5}
                                        y2={bottomLineY}
                                        stroke="#0f172a"
                                        strokeWidth={1.4}
                                      />
                                      <line
                                        x1={bx}
                                        y1={baseY}
                                        x2={bx}
                                        y2={bottomLineY}
                                        stroke="#0f172a"
                                        strokeWidth={3.5}
                                      />
                                    </g>
                                  )}
                                </g>
                              );
                            })()}
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
                {/* Active Playback Playhead Cursor across all staves */}
                {(isPlaying || isPaused) && (
                  <line
                    x1={
                      leftMarginWidth +
                      (playingMeasureNum - 1) * measureWidth +
                      28 +
                      (playingBeatInMeasure / Math.max(1, beatsPerMeasure)) *
                        (measureWidth - 52)
                    }
                    y1={36}
                    x2={
                      leftMarginWidth +
                      (playingMeasureNum - 1) * measureWidth +
                      28 +
                      (playingBeatInMeasure / Math.max(1, beatsPerMeasure)) *
                        (measureWidth - 52)
                    }
                    y2={svgHeight - 24}
                    stroke="#0EA5E9"
                    strokeWidth={2.8}
                  />
                )}
              </svg>
            </div>
            {/* =================================================================
                BARRA INFERIOR: CONTROLES DE REPRODUCCIÓN, VOLUMEN Y TEMPO (Section 5)
               ================================================================= */}
            <div className="mt-3 p-3 rounded-xl bg-[#060D1A] border border-slate-800 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 text-xs min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    handleStopPlayback();
                    setTimeout(handleStartPlayback, 40);
                  }}
                  title="Reiniciar desde el compás 1"
                  className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                {!isPlaying ? (
                  <button
                    onClick={handleStartPlayback}
                    className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold flex items-center gap-2 shadow-lg shadow-sky-500/20"
                  >
                    <Play className="w-4 h-4 fill-slate-950" />
                    {isPaused ? 'Continuar Reproducción' : 'Reproducir Partitura'}
                  </button>
                ) : (
                  <button
                    onClick={handlePausePlayback}
                    className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold flex items-center gap-2"
                  >
                    <Pause className="w-4 h-4 fill-slate-950" />
                    Pausar
                  </button>
                )}
                <button
                  onClick={handleStopPlayback}
                  className="px-3.5 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500 border border-rose-500/40 text-rose-300 hover:text-white font-bold flex items-center gap-1.5 transition"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  Detener
                </button>
                {/* Playback Target Selector (All Instruments vs Selected Instrument) */}
                <select
                  value={playbackMode}
                  onChange={(e) => setPlaybackMode(e.target.value as typeof playbackMode)}
                  className="w-full sm:w-auto max-w-full min-w-0 truncate bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sky-300 font-bold"
                >
                  <option value="todos">🎼 Todos los Instrumentos Juntos</option>
                  <option value="instrumento_activo">
                    🎯 Solo Instrumento Seleccionado
                  </option>
                </select>
              </div>
              {/* Digital Measure / Beat Indicator */}
              <div className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 font-mono text-xs flex items-center gap-4">
                <span className="text-sky-400 font-bold">
                  COMPÁS: {playingMeasureNum} / {workingComp.compases.length}
                </span>
                <span className="text-amber-300 font-bold">
                  PULSO: {(playingBeatInMeasure + 1).toFixed(1)}
                </span>
              </div>
              {/* Tempo BPM & Master Volume */}
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400 font-bold">Tempo:</span>
                  <input
                    type="range"
                    min={50}
                    max={200}
                    value={workingComp.bpm}
                    onChange={(e) =>
                      commitCompositionChange({
                        ...workingComp,
                        bpm: Number(e.target.value) || 120,
                      })
                    }
                    className="w-24 accent-sky-400"
                  />
                  <span className="font-mono font-bold text-amber-300 w-16">
                    {workingComp.bpm} BPM
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-sky-400" />
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={masterVol}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setMasterVol(v);
                      scoreAudioPlayer.setMasterVolume(v / 100);
                    }}
                    className="w-20 accent-sky-400"
                  />
                  <span className="font-mono text-slate-300 w-9">{masterVol}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Modal: Nueva Composición desde Cero */}
      {showNewCompModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-slate-700 rounded-2xl max-w-xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <h3 className="text-lg font-extrabold text-white">
                Crear Nueva Partitura / Composición Musical
              </h3>
              <button
                onClick={() => setShowNewCompModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateNewComposition} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Título de la Composición *
                  </label>
                  <input
                    type="text"
                    required
                    value={newCompForm.titulo}
                    onChange={(e) =>
                      setNewCompForm({ ...newCompForm, titulo: e.target.value })
                    }
                    placeholder="Ej. Marcha del Bicentenario"
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Subtítulo</label>
                  <input
                    type="text"
                    value={newCompForm.subtitulo}
                    onChange={(e) =>
                      setNewCompForm({ ...newCompForm, subtitulo: e.target.value })
                    }
                    placeholder="Obertura para Vientos y Percusión"
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Compositor *</label>
                  <input
                    type="text"
                    required
                    value={newCompForm.compositor}
                    onChange={(e) =>
                      setNewCompForm({ ...newCompForm, compositor: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Arreglista</label>
                  <input
                    type="text"
                    value={newCompForm.arreglista}
                    onChange={(e) =>
                      setNewCompForm({ ...newCompForm, arreglista: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Banda Asociada</label>
                  <select
                    value={newCompForm.bandaId}
                    onChange={(e) =>
                      setNewCompForm({ ...newCompForm, bandaId: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  >
                    {db.bandas.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Género Musical</label>
                  <select
                    value={newCompForm.genero}
                    onChange={(e) =>
                      setNewCompForm({
                        ...newCompForm,
                        genero: e.target.value as ComposicionMusical['genero'],
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  >
                    <option value="Fanfarria de Apertura">Fanfarria de Apertura</option>
                    <option value="Marcha Militar / Cívica">Marcha Militar / Cívica</option>
                    <option value="Show Corps-Style">Show Corps-Style</option>
                    <option value="Obra Sinfónica">Obra Sinfónica</option>
                    <option value="Cadencia de Percusión">Cadencia de Percusión</option>
                    <option value="Himno Institucional">Himno Institucional</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Dificultad</label>
                  <select
                    value={newCompForm.dificultad}
                    onChange={(e) =>
                      setNewCompForm({
                        ...newCompForm,
                        dificultad: e.target.value as ComposicionMusical['dificultad'],
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  >
                    <option value="Grado 1 (Inicial)">Grado 1 (Inicial)</option>
                    <option value="Grado 2 (Estudiantil)">Grado 2 (Estudiantil)</option>
                    <option value="Grado 3 (Intermedio)">Grado 3 (Intermedio)</option>
                    <option value="Grado 4 (Avanzado)">Grado 4 (Avanzado)</option>
                    <option value="Grado 5 (Campeonato)">Grado 5 (Campeonato)</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Tonalidad</label>
                  <select
                    value={newCompForm.tonalidadConcierto}
                    onChange={(e) =>
                      setNewCompForm({
                        ...newCompForm,
                        tonalidadConcierto: Number(e.target.value),
                      })
                    }
                    className="w-full px-2.5 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  >
                    {TONALIDADES_QUINTAS.map((k) => (
                      <option key={k.quintas} value={k.quintas}>
                        {k.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Compás</label>
                  <select
                    value={newCompForm.indicacionCompas}
                    onChange={(e) =>
                      setNewCompForm({ ...newCompForm, indicacionCompas: e.target.value })
                    }
                    className="w-full px-2.5 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white font-mono"
                  >
                    <option value="4/4">4/4</option>
                    <option value="2/4">2/4</option>
                    <option value="3/4">3/4</option>
                    <option value="6/8">6/8</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Tempo BPM</label>
                  <input
                    type="number"
                    min={40}
                    max={220}
                    value={newCompForm.bpm}
                    onChange={(e) =>
                      setNewCompForm({ ...newCompForm, bpm: Number(e.target.value) })
                    }
                    className="w-full px-2.5 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Compases Inic.</label>
                  <input
                    type="number"
                    min={2}
                    max={24}
                    value={newCompForm.numCompases}
                    onChange={(e) =>
                      setNewCompForm({ ...newCompForm, numCompases: Number(e.target.value) })
                    }
                    className="w-full px-2.5 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Carpeta Organizadora</label>
                <input
                  type="text"
                  value={newCompForm.carpeta}
                  onChange={(e) =>
                    setNewCompForm({ ...newCompForm, carpeta: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowNewCompModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sky-500 text-slate-950 font-extrabold"
                >
                  Crear Partitura en Blanco
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal: Instrumento Personalizado Configurable */}
      {showCustomInstModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-base font-extrabold text-white mb-3">
              Añadir Instrumento Configurable
            </h3>
            <form onSubmit={handleAddCustomInstrument} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Nombre del Instrumento *
                </label>
                <input
                  type="text"
                  required
                  value={customInstForm.nombre}
                  onChange={(e) =>
                    setCustomInstForm({ ...customInstForm, nombre: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Clave Musical</label>
                  <select
                    value={customInstForm.clave}
                    onChange={(e) =>
                      setCustomInstForm({
                        ...customInstForm,
                        clave: e.target.value as ClaveMusical,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  >
                    <option value="sol">Clave de Sol (𝄞)</option>
                    <option value="fa">Clave de Fa (𝄢)</option>
                    <option value="do">Clave de Do (𝄡)</option>
                    <option value="percusion">Clave de Percusión (𝄥)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Transposición (Semitonos)
                  </label>
                  <select
                    value={customInstForm.semitonosTransposicion}
                    onChange={(e) =>
                      setCustomInstForm({
                        ...customInstForm,
                        semitonosTransposicion: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  >
                    <option value={0}>Do Concierto (0 st)</option>
                    <option value={2}>Si bemol B♭ (+2 st)</option>
                    <option value={7}>Fa (+7 st)</option>
                    <option value={9}>Mi bemol E♭ (+9 st)</option>
                    <option value={14}>Si bemol 9na (+14 st)</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCustomInstModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 font-bold"
                >
                  Añadir al Score
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal: Confirmar Eliminación de Composición */}
      {confirmDeleteCompId && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-rose-500/40 rounded-2xl max-w-md w-full p-6">
            <h3 className="text-base font-extrabold text-white">
              ¿Confirmar eliminación de partitura?
            </h3>
            <p className="text-xs text-slate-300 mt-2">
              Esta acción eliminará la composición seleccionada de la biblioteca de partituras.
            </p>
            <div className="flex justify-end gap-2 mt-5">
              <button
                onClick={() => setConfirmDeleteCompId(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  deleteComposicion(confirmDeleteCompId);
                  setConfirmDeleteCompId(null);
                  const remaining = composicionesList.filter(
                    (c) => c.id !== confirmDeleteCompId
                  );
                  if (remaining[0]) handleSelectComposition(remaining[0].id);
                }}
                className="px-4 py-2 rounded-xl bg-rose-500 text-white text-xs font-bold"
              >
                Sí, Eliminar Partitura
              </button>
            </div>
          </div>
        </div>
      )}
      {/* =====================================================================
          MODAL: AYUDA DE TECLADO / TECLADO MIDI
         ===================================================================== */}
      {showKeyboardModal && (
        <div className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-slate-700 rounded-2xl max-w-2xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <div>
                <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                  <Keyboard className="w-5 h-5 text-sky-400" />
                  Escribir notas con el teclado
                </h3>
                <p className="text-[11px] text-slate-400 mt-1">
                  Todo el mapeo es configurable: puedes usar las teclas que prefieras o conectar un
                  teclado MIDI por USB.
                </p>
              </div>
              <button
                onClick={() => setShowKeyboardModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#060D1A] border border-slate-800 space-y-1.5">
                <span className="font-bold text-sky-400 uppercase text-[10px]">Notas</span>
                <div className="flex flex-wrap gap-1.5">
                  {(['do', 're', 'mi', 'fa', 'sol', 'la', 'si'] as AccionTeclado[]).map((a) => (
                    <span
                      key={a}
                      className="px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 font-mono text-white"
                    >
                      <strong className="text-sky-300">{keyboardMap[a].toUpperCase()}</strong> ={' '}
                      {a.charAt(0).toUpperCase() + a.slice(1)}
                    </span>
                  ))}
                </div>
                <p className="text-[10px] text-slate-500">
                  Cada tecla inserta la nota en el siguiente pulso libre del compás seleccionado.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#060D1A] border border-slate-800 space-y-1.5">
                <span className="font-bold text-emerald-400 uppercase text-[10px]">Figuras</span>
                <div className="flex flex-wrap gap-1.5">
                  {FIGURAS_ORDENADAS.map((f, i) => (
                    <button
                      key={f}
                      onClick={() => setActiveFigura(f)}
                      className={`px-2 py-1 rounded-lg border font-mono ${
                        activeFigura === f
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                          : 'bg-slate-800 border-slate-700 text-slate-300'
                      }`}
                    >
                      <strong>{keyboardMap[`figura${i + 1}` as AccionTeclado]}</strong>{' '}
                      {DURACION_LABELS[f].nombre}
                    </button>
                  ))}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#060D1A] border border-slate-800 space-y-2">
                <span className="font-bold text-amber-400 uppercase text-[10px]">
                  Octava y alteraciones
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setOctavaTeclado((o) => Math.max(1, o - 1))}
                    className="px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 font-bold"
                  >
                    ↓
                  </button>
                  <span className="font-mono font-bold text-white">Octava {octavaTeclado}</span>
                  <button
                    onClick={() => setOctavaTeclado((o) => Math.min(7, o + 1))}
                    className="px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 font-bold"
                  >
                    ↑
                  </button>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {keyboardMap.octavaAbajo}/{keyboardMap.octavaArriba}
                  </span>
                </div>
                <div className="flex gap-1.5">
                  {(['sostenido', 'bemol', 'becuadro'] as AccionTeclado[]).map((a) => (
                    <button
                      key={a}
                      onClick={() =>
                        setAlteracionTeclado(
                          a === 'sostenido' ? 'sostenido' : a === 'bemol' ? 'bemol' : 'ninguna'
                        )
                      }
                      className={`px-2 py-1 rounded-lg border font-bold ${
                        alteracionTeclado === a ||
                        (a === 'becuadro' && alteracionTeclado === 'ninguna')
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-slate-800 border-slate-700 text-slate-300'
                      }`}
                    >
                      {a === 'sostenido' ? '♯' : a === 'bemol' ? '♭' : '♮'} ({keyboardMap[a]})
                    </button>
                  ))}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#060D1A] border border-slate-800 space-y-1.5">
                <span className="font-bold text-fuchsia-400 uppercase text-[10px]">Otros atajos</span>
                <ul className="space-y-1 text-[11px] text-slate-300 font-mono">
                  <li>
                    <strong>{keyboardMap.silencio}</strong> silencio ·{' '}
                    <strong>{keyboardMap.puntillo}</strong> puntillo ·{' '}
                    <strong>{keyboardMap.ligadura}</strong> ligadura
                  </li>
                  <li>
                    <strong>{keyboardMap.borrar}</strong> borrar nota ·{' '}
                    <strong>{keyboardMap.compasAnterior}</strong>/<strong>{keyboardMap.compasSiguiente}</strong>{' '}
                    cambiar compás
                  </li>
                  <li>
                    <strong>Ctrl+Z</strong> deshacer · <strong>Ctrl+Y</strong> rehacer
                  </li>
                </ul>
                <div className="mt-2 pt-2 border-t border-slate-800 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="text-[10px] text-slate-400">MIDI: {midiStatus}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 mt-4">
              <button
                onClick={() => setShowKeymapModal(true)}
                className="px-3 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-300 font-bold text-xs flex items-center gap-1.5"
              >
                <Sliders className="w-3.5 h-3.5" />
                Configurar mi teclado
              </button>
              <button
                onClick={() => setShowKeyboardModal(false)}
                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
      {/* =====================================================================
          MODAL: REASIGNAR TECLAS
         ===================================================================== */}
      {showKeymapModal && (
        <div className="fixed inset-0 z-[85] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-slate-700 rounded-2xl max-w-xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <Sliders className="w-5 h-5 text-sky-400" />
                Configurar mi teclado
              </h3>
              <button
                onClick={() => {
                  setShowKeymapModal(false);
                  setRebindAction(null);
                }}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mb-3">
              Haz clic en una acción y pulsa la tecla que quieras usar. Se guarda automáticamente en
              este navegador.
            </p>
            <div className="grid sm:grid-cols-2 gap-1.5">
              {(Object.keys(TECLADO_POR_DEFECTO) as AccionTeclado[]).map((a) => (
                <button
                  key={a}
                  onClick={() => setRebindAction(a)}
                  className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-[11px] transition ${
                    rebindAction === a
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-[#060D1A] border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <span className="truncate">{ETIQUETAS_TECLADO[a]}</span>
                  <span className="font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-sky-300 shrink-0">
                    {rebindAction === a ? 'pulsa una tecla…' : keyboardMap[a]}
                  </span>
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between mt-4">
              <button
                onClick={() => {
                  setKeyboardMap({ ...TECLADO_POR_DEFECTO });
                  guardarMapaTeclado({ ...TECLADO_POR_DEFECTO });
                  notify('Atajos restablecidos a los valores por defecto', 'info');
                }}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs"
              >
                Restablecer
              </button>
              <button
                onClick={() => {
                  setShowKeymapModal(false);
                  setRebindAction(null);
                }}
                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs"
              >
                Listo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
