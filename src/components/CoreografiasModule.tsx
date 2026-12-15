import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Plus,
  Copy,
  Trash2,
  Save,
  Download,
  FileText,
  Printer,
  Grid,
  Eye,
  Volume2,
  VolumeX,
  ArrowLeft,
  ArrowRight,
  UserPlus,
  Users,
  Sparkles,
  Move,
  Maximize2,
  Minimize2,
  FlipHorizontal,
  FlipVertical,
  RotateCw,
  Layers,
  FileSpreadsheet,
  X,
  Image as ImageIcon,
  PenTool,
  Music2,
  PersonStanding,
  ScanLine,
  Upload,
  Sliders,
  Wand2,
  Link2,
  CircleStop,
  Undo2,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import {
  Coreografia,
  EscenaCoreografia,
  PosicionIntegrante,
  SeccionBanda,
  TipoCampo,
  TipoFormacion,
  TipoTrayectoria,
} from '../types';
import {
  analyzeAndExtractImageFormation,
  applyFormationToPositions,
  applyPointsToPositions,
  calculateMovementMetrics,
  distributeAlongStrokes,
  formatFieldCoordinate,
  interpolatePosition,
  PuntoNormalizado,
  SECTION_COLORS,
} from '../utils/formationGenerators';
import { ComposicionMusical, getBeatsPerMeasure } from '../utils/musicTheoryEngine';
import { scoreAudioPlayer } from '../utils/scoreAudioPlayer';
import { INITIAL_COMPOSICIONES } from '../data/initialCompositions';
import { audioEngine } from '../utils/audioEngine';
import {
  exportChoreographyCoordinateSheetPDF,
  exportDrillSceneToPNG,
  exportJSONFile,
  exportToExcelCSV,
} from '../utils/exportHelpers';
/**
 * Figura humana estilizada que representa a un integrante de la banda en el campo.
 * Se dibuja centrada en el origen y se escala en unidades del campo (1 % = 10 px).
 */
const PersonaSimbolo = ({
  color,
  selected,
  seccion,
}: {
  color: string;
  selected: boolean;
  seccion?: string;
}) => {
  const instrumento =
    seccion === 'Batería / Percusión' ? '#FDE68A' : seccion === 'Guardia de Honor' ? '#E9D5FF' : '#E2E8F0';
  return (
    <g>
      <ellipse cx={0} cy={13.5} rx={9} ry={3} fill="rgba(2,6,23,0.45)" />
      {/* Piernas */}
      <rect x={-5.4} y={1.5} width={4.2} height={11.5} rx={1.7} fill={color} stroke="#060D1A" strokeWidth={0.7} />
      <rect x={1.2} y={1.5} width={4.2} height={11.5} rx={1.7} fill={color} stroke="#060D1A" strokeWidth={0.7} />
      {/* Torso */}
      <path
        d="M -6.8 2 Q 0 -1.6 6.8 2 L 5.6 -8.2 Q 0 -11 -5.6 -8.2 Z"
        fill={color}
        stroke={selected ? '#FACC15' : '#060D1A'}
        strokeWidth={selected ? 1.6 : 0.9}
      />
      {/* Brazos */}
      <rect x={-9.4} y={-7.6} width={2.7} height={8.4} rx={1.35} fill={color} stroke="#060D1A" strokeWidth={0.6} />
      <rect x={6.7} y={-7.6} width={2.7} height={8.4} rx={1.35} fill={color} stroke="#060D1A" strokeWidth={0.6} />
      {/* Instrumento (brilla para distinguir el atril) */}
      <rect x={-1.7} y={-9.8} width={3.4} height={7.4} rx={1.1} fill={instrumento} opacity={0.92} />
      {/* Cabeza */}
      <circle cx={0} cy={-12.4} r={4.3} fill="#FCE7D2" stroke="#060D1A" strokeWidth={0.8} />
      {/* Gorra de banda */}
      <path d="M -4.4 -14.6 Q 0 -18.2 4.4 -14.6 L 4.4 -13.4 L -4.4 -13.4 Z" fill="#0F172A" />
    </g>
  );
};

export const CoreografiasModule: React.FC = () => {
  const {
    db,
    currentPermissions,
    saveCoreografia,
    duplicateCoreografia,
    deleteCoreografia,
    notify,
  } = useApp();
  const [selectedCorId, setSelectedCorId] = useState<string>(
    db.coreografias[0]?.id || 'cor-01'
  );
  // Local editable working copy of the active choreography
  const [workingCor, setWorkingCor] = useState<Coreografia>(() => {
    return JSON.parse(
      JSON.stringify(db.coreografias[0] || {})
    );
  });
  // Sync when switching choreography ID
  const handleSelectCoreografia = (id: string) => {
    const found = db.coreografias.find((c) => c.id === id);
    if (found) {
      setIsPlaying(false);
      setSelectedCorId(id);
      setWorkingCor(JSON.parse(JSON.stringify(found)));
      setActiveSceneIdx(0);
      setSimProgress(0);
    }
  };
  const [activeSceneIdx, setActiveSceneIdx] = useState<number>(0);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>('m-1');
  const [selectedSectionFilter, setSelectedSectionFilter] = useState<string>('todas');
  const [letterInput, setLetterInput] = useState<string>('AR');
  // Visual toggles
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [snapToGrid, setSnapToGrid] = useState<boolean>(false);
  const [showTrajectories, setShowTrajectories] = useState<boolean>(true);
  const [showNumbers, setShowNumbers] = useState<boolean>(true);
  const [showNames, setShowNames] = useState<boolean>(false);
  const [is3DView, setIs3DView] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [cursorCoords, setCursorCoords] = useState<{ x: number; y: number } | null>(null);
  // Simulator state
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  // Global normalized simulation count across all scenes
  const [simSceneFloat, setSimSceneFloat] = useState<number>(0); // e.g., 0.0 = Scene 1 start, 1.0 = Scene 2 end, etc.
  const [simProgress, setSimProgress] = useState<number>(0); // 0..1 within current transition
  // Modals
  const [showAddMemberModal, setShowAddMemberModal] = useState<boolean>(false);
  const [showNewCorModal, setShowNewCorModal] = useState<boolean>(false);
  const [newCorName, setNewCorName] = useState<string>('');
  const [newMemberForm, setNewMemberForm] = useState<{
    numero: string;
    nombre: string;
    instrumento: string;
    seccion: SeccionBanda;
  }>({
    numero: 'T4',
    nombre: '',
    instrumento: 'Trompeta Si♭',
    seccion: 'Viento Metal',
  });
  // --- Personitas en el campo, formaciones libres / desde imagen y vínculo musical ---
  const [showPersons, setShowPersons] = useState<boolean>(true);
  const [showImageModal, setShowImageModal] = useState<boolean>(false);
  const [showCustomFormModal, setShowCustomFormModal] = useState<boolean>(false);
  const [showMusicModal, setShowMusicModal] = useState<boolean>(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageData, setImageData] = useState<ImageData | null>(null);
  const [imageThreshold, setImageThreshold] = useState<number>(128);
  const [imageInvert, setImageInvert] = useState<boolean>(false);
  const [imagePoints, setImagePoints] = useState<PuntoNormalizado[]>([]);
  const [imageQualityWarning, setImageQualityWarning] = useState<string | null>(null);
  const [imageTargetCount, setImageTargetCount] = useState<number>(12);
  const [customStrokes, setCustomStrokes] = useState<PuntoNormalizado[][]>([]);
  const [activeStroke, setActiveStroke] = useState<PuntoNormalizado[] | null>(null);
  const [closeCustomPath, setCloseCustomPath] = useState<boolean>(false);
  const [customTargetCount, setCustomTargetCount] = useState<number>(12);
  const isDrawingCustomRef = useRef<boolean>(false);
  const [musicSync, setMusicSync] = useState<boolean>(true);
  const [isMusicPlaying, setIsMusicPlaying] = useState<boolean>(false);
  const [countsPerScene, setCountsPerScene] = useState<number>(8);
  // Dragging ref
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingMemberRef = useRef<string | null>(null);
  const lastMetronomeCountRef = useRef<number>(-1);
  const scenes = workingCor.escenas || [];
  const currentScene: EscenaCoreografia =
    scenes[activeSceneIdx] || scenes[0] || {
      id: 'esc-1',
      orden: 1,
      nombre: 'Escena 1',
      conteos: 16,
      compasInicio: 1,
      compasFin: 4,
      formacion: 'rectangulo',
      notas: '',
      posiciones: [],
    };
  const previousScene: EscenaCoreografia | null =
    activeSceneIdx > 0 ? scenes[activeSceneIdx - 1] : null;
  // Animation loop for the Simulator (60fps requestAnimationFrame)
  useEffect(() => {
    if (!isPlaying) {
      lastMetronomeCountRef.current = -1;
      return;
    }
    if (scenes.length < 2) {
      notify('Agrega al menos 2 escenas en la línea de tiempo para animar desplazamientos.', 'info');
      setIsPlaying(false);
      return;
    }
    let animationFrameId: number;
    let lastTime = performance.now();
    const step = (now: number) => {
      const dtSec = (now - lastTime) / 1000;
      lastTime = now;
      setSimSceneFloat((prevFloat) => {
        const maxTransitionIndex = scenes.length - 1;
        const transitionIdx = Math.min(maxTransitionIndex - 1, Math.floor(prevFloat));
        const targetScene = scenes[transitionIdx + 1] || scenes[scenes.length - 1];
        const sceneCounts = Math.max(4, targetScene.conteos || 16);
        const beatsPerSec = ((workingCor.bpm || 120) / 60) * playbackSpeed;
        const deltaSceneFraction = ( dtSec * beatsPerSec ) / sceneCounts;
        const nextFloat = prevFloat + deltaSceneFraction;
        // Trigger metronome click on integer count boundaries
        const currentCountInt = Math.floor((nextFloat - Math.floor(nextFloat)) * sceneCounts);
        if (soundEnabled && currentCountInt !== lastMetronomeCountRef.current) {
          lastMetronomeCountRef.current = currentCountInt;
          audioEngine.playMetronomeClick(currentCountInt % 4 === 0, 0.16);
        }
        if (nextFloat >= maxTransitionIndex) {
          setIsPlaying(false);
          setActiveSceneIdx(maxTransitionIndex);
          setSimProgress(0);
          return maxTransitionIndex;
        }
        const newSceneIdx = Math.min(maxTransitionIndex, Math.floor(nextFloat) + 1);
        setActiveSceneIdx(newSceneIdx);
        setSimProgress(nextFloat - Math.floor(nextFloat));
        return nextFloat;
      });
      animationFrameId = requestAnimationFrame(step);
    };
    animationFrameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animationFrameId);
  }, [isPlaying, playbackSpeed, scenes, workingCor.bpm, soundEnabled]);
  // Compute displayed positions (either static scene or interpolated during simulation)
  const displayedPositions: PosicionIntegrante[] = useMemo(() => {
    if (!isPlaying && simProgress === 0) {
      return currentScene.posiciones;
    }
    const maxIdx = scenes.length - 1;
    const fromIdx = Math.min(maxIdx - 1, Math.max(0, Math.floor(simSceneFloat)));
    const toIdx = Math.min(maxIdx, fromIdx + 1);
    const localT = simSceneFloat - fromIdx;
    const fromScene = scenes[fromIdx];
    const toScene = scenes[toIdx];
    if (!fromScene || !toScene) return currentScene.posiciones;
    return toScene.posiciones.map((endPos) => {
      const startPos =
        fromScene.posiciones.find((p) => p.integranteId === endPos.integranteId) || endPos;
      const interp = interpolatePosition(startPos, endPos, localT);
      return {
        ...endPos,
        x: Number(interp.x.toFixed(2)),
        y: Number(interp.y.toFixed(2)),
      };
    });
  }, [isPlaying, simProgress, simSceneFloat, scenes, currentScene]);
  // Pointer / Drag handlers on the SVG Field
  const getNormalizedCoordsFromEvent = (
    clientX: number,
    clientY: number
  ): { x: number; y: number } | null => {
    if (!svgRef.current) return null;
    const rect = svgRef.current.getBoundingClientRect();
    let nx = ((clientX - rect.left) / rect.width) * 100;
    let ny = ((clientY - rect.top) / rect.height) * 100;
    nx = Math.max(2, Math.min(98, nx));
    ny = Math.max(4, Math.min(96, ny));
    if (snapToGrid) {
      // Snap to 1.25% horizontal (1 step of 8-to-5) and 2.5% vertical
      nx = Math.round(nx / 1.25) * 1.25;
      ny = Math.round(ny / 2.5) * 2.5;
    }
    return {
      x: Number(nx.toFixed(2)),
      y: Number(ny.toFixed(2)),
    };
  };
  const handlePointerMoveField = (e: React.PointerEvent<SVGSVGElement>) => {
    const coords = getNormalizedCoordsFromEvent(e.clientX, e.clientY);
    if (coords) setCursorCoords(coords);
    if (!draggingMemberRef.current || isPlaying) return;
    if (!coords) return;
    const memberId = draggingMemberRef.current;
    setWorkingCor((prev) => ({
      ...prev,
      escenas: prev.escenas.map((esc, idx) =>
        idx === activeSceneIdx
          ? {
              ...esc,
              posiciones: esc.posiciones.map((pos) =>
                pos.integranteId === memberId
                  ? { ...pos, x: coords.x, y: coords.y }
                  : pos
              ),
            }
          : esc
      ),
    }));
  };
  const handlePointerUpField = () => {
    draggingMemberRef.current = null;
  };
  // Apply automatic formation to current scene
  const handleApplyFormation = (tipo: TipoFormacion) => {
    if (isPlaying) setIsPlaying(false);
    const targetIds =
      selectedSectionFilter === 'todas'
        ? undefined
        : currentScene.posiciones
            .filter((p) => p.seccion === selectedSectionFilter)
            .map((p) => p.integranteId);
    const updatedPositions = applyFormationToPositions(
      currentScene.posiciones,
      tipo,
      { letra: letterInput, selectedIds: targetIds }
    );
    setWorkingCor((prev) => ({
      ...prev,
      escenas: prev.escenas.map((esc, idx) =>
        idx === activeSceneIdx
          ? { ...esc, formacion: tipo, posiciones: updatedPositions }
          : esc
      ),
    }));
    notify(
      `Formación "${tipo.replace('_', ' ').toUpperCase()}" distribuida en ${currentScene.nombre}`,
      'exito'
    );
  };
  // ===========================================================================
  // FORMACIONES PERSONALIZADAS: PUNTOS LIBRES Y ESCANEO DE IMAGEN
  // ===========================================================================
  const aplicarPosiciones = (
    posiciones: PosicionIntegrante[],
    formacion: string,
    mensaje: string
  ) => {
    setWorkingCor((prev) => ({
      ...prev,
      escenas: prev.escenas.map((esc, idx) =>
        idx === activeSceneIdx ? { ...esc, posiciones, formacion } : esc
      ),
    }));
    notify(mensaje, 'exito');
  };

  const handleProcesarImagen = (
    data: ImageData,
    threshold: number,
    invert: boolean,
    count: number,
    autoDetect = false
  ): PuntoNormalizado[] => {
    const res = analyzeAndExtractImageFormation(data.data, data.width, data.height, count, {
      threshold,
      invert,
      margin: 8,
      autoDetect,
    });
    if (autoDetect) {
      setImageThreshold(res.suggestedThreshold);
      setImageInvert(res.detectedInvert);
    }
    setImageQualityWarning(res.qualityWarning);
    return res.points;
  };

  const handleImageFile = (file: File) => {
    const url = URL.createObjectURL(file);
    setImagePreviewUrl(url);
    const img = new Image();
    img.onload = () => {
      const maxSide = 460;
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const w = Math.max(8, Math.round(img.width * scale));
      const h = Math.max(8, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h);
      setImageData(data);
      const count = Math.max(1, Math.min(currentScene.posiciones.length, imageTargetCount || currentScene.posiciones.length));
      setImageTargetCount(count);
      const pts = handleProcesarImagen(
        data,
        imageThreshold,
        imageInvert,
        count,
        true
      );
      setImagePoints(pts);
      if (pts.length === 0) {
        notify('No se detectó una figura clara. Revisa la advertencia de contraste o ajusta el umbral.', 'alerta');
      }
    };
    img.onerror = () => notify('No se pudo leer la imagen seleccionada (usa PNG o JPG válido).', 'alerta');
    img.src = url;
  };

  const handleAplicarImagen = () => {
    if (imagePoints.length === 0) {
      notify('Primero sube una imagen y verifica la vista previa antes de aplicar.', 'alerta');
      return;
    }
    const baseTargets =
      selectedSectionFilter === 'todas'
        ? currentScene.posiciones.map((p) => p.integranteId)
        : currentScene.posiciones
            .filter((p) => p.seccion === selectedSectionFilter)
            .map((p) => p.integranteId);
    const targetIds = baseTargets.slice(0, imagePoints.length);
    const nuevas = applyPointsToPositions(currentScene.posiciones, imagePoints, targetIds);
    aplicarPosiciones(
      nuevas,
      'personalizada',
      `Formación aplicada desde imagen: ${imagePoints.length} integrantes sobre los contornos detectados.`
    );
    setShowImageModal(false);
  };

  const customPreviewPoints = useMemo(() => {
    const strokes = activeStroke && activeStroke.length > 0 ? [...customStrokes, activeStroke] : customStrokes;
    const targetCount = Math.max(1, Math.min(currentScene.posiciones.length, customTargetCount));
    return distributeAlongStrokes(strokes, targetCount, { closeLast: closeCustomPath });
  }, [customStrokes, activeStroke, customTargetCount, closeCustomPath, currentScene.posiciones.length]);

  const handleAplicarPuntosLibres = () => {
    if (customStrokes.length === 0 || customStrokes.every((s) => s.length < 2)) {
      notify('Dibuja al menos un trazo continuo sobre el lienzo para formar la figura.', 'alerta');
      return;
    }
    const baseTargets =
      selectedSectionFilter === 'todas'
        ? currentScene.posiciones.map((p) => p.integranteId)
        : currentScene.posiciones
            .filter((p) => p.seccion === selectedSectionFilter)
            .map((p) => p.integranteId);
    const count = Math.max(1, Math.min(baseTargets.length, customTargetCount));
    const targetIds = baseTargets.slice(0, count);
    const pts = distributeAlongStrokes(customStrokes, count, { closeLast: closeCustomPath });
    const nuevas = applyPointsToPositions(currentScene.posiciones, pts, targetIds);
    aplicarPosiciones(
      nuevas,
      'personalizada',
      `Formación dibujada aplicada (${count} integrantes en ${customStrokes.length} trazo(s)).`
    );
    setShowCustomFormModal(false);
  };

  // ===========================================================================
  // MÚSICA VINCULADA: la coreografía se planifica según la obra que se tocará
  // ===========================================================================
  const composicionesDisponibles: ComposicionMusical[] = useMemo(
    () =>
      db.composiciones && db.composiciones.length > 0
        ? db.composiciones
        : INITIAL_COMPOSICIONES,
    [db.composiciones]
  );

  const linkedComposition = useMemo(
    () => composicionesDisponibles.find((c) => c.id === workingCor.composicionId) || null,
    [composicionesDisponibles, workingCor.composicionId]
  );

  const handleVincularMusica = (compId: string) => {
    const comp = composicionesDisponibles.find((c) => c.id === compId);
    setWorkingCor((prev) => ({
      ...prev,
      composicionId: comp?.id,
      musicaTitulo: comp?.titulo,
      bpm: comp ? comp.bpm : prev.bpm,
      compas: comp ? comp.indicacionCompas : prev.compas,
    }));
    if (comp) {
      notify(
        `Música vinculada: "${comp.titulo}" (${comp.indicacionCompas} · ${comp.bpm} BPM). La coreografía usará estos parámetros.`,
        'exito'
      );
    }
  };

  const handleGenerarDesdeMusica = () => {
    const comp = linkedComposition;
    if (!comp) {
      notify('Vincula primero una composición musical en el selector "Música".', 'alerta');
      return;
    }
    const beats = getBeatsPerMeasure(comp.indicacionCompas);
    const totalCounts = Math.max(1, comp.compases.length * beats);
    const cps = Math.max(1, countsPerScene);
    const numScenes = Math.max(1, Math.round(totalCounts / cps));
    const formaciones: TipoFormacion[] = [
      'linea_horizontal',
      'diagonal',
      'rectangulo',
      'circulo',
      'estrella',
      'flecha',
      'linea_vertical',
      'rombo',
    ];
    if (
      scenes.length > 0 &&
      !window.confirm(
        `Se reemplazarán las ${scenes.length} escenas actuales por una secuencia nueva sincronizada con "${comp.titulo}". ¿Continuar?`
      )
    ) {
      return;
    }
    const basePositions = currentScene.posiciones.length
      ? currentScene.posiciones
      : scenes[0]?.posiciones || [];
    if (basePositions.length === 0) {
      notify('La escena actual no tiene integrantes en el campo.', 'alerta');
      return;
    }
    const targetIds =
      selectedSectionFilter === 'todas'
        ? undefined
        : basePositions
            .filter((p) => p.seccion === selectedSectionFilter)
            .map((p) => p.integranteId);
    const nuevas: EscenaCoreografia[] = Array.from({ length: numScenes }).map((_, i) => {
      const formacion = formaciones[i % formaciones.length];
      const posiciones = applyFormationToPositions(basePositions, formacion, {
        letra: letterInput,
        selectedIds: targetIds,
      });
      return {
        id: `esc-${Date.now()}-${i}`,
        orden: i + 1,
        nombre: `Bloque ${i + 1} · ${formacion.replace('_', ' ')}`,
        conteos: cps,
        compasInicio: Math.floor((i * cps) / beats) + 1,
        compasFin: Math.max(1, Math.floor(((i + 1) * cps - 1) / beats) + 1),
        formacion,
        notas: `Sincronizado con "${comp.titulo}" · ${comp.indicacionCompas} · ${comp.bpm} BPM`,
        posiciones,
      };
    });
    setWorkingCor((prev) => ({
      ...prev,
      bpm: comp.bpm,
      compas: comp.indicacionCompas,
      composicionId: comp.id,
      musicaTitulo: comp.titulo,
      escenas: nuevas,
    }));
    setActiveSceneIdx(0);
    setSimSceneFloat(0);
    setSimProgress(0);
    notify(
      `Coreografía generada desde la música: ${numScenes} escenas de ${cps} conteos sobre "${comp.titulo}".`,
      'exito'
    );
  };

  const handleEscucharMusica = () => {
    const comp = linkedComposition;
    if (!comp) {
      notify('Vincula primero una composición musical.', 'alerta');
      return;
    }
    if (isMusicPlaying) {
      scoreAudioPlayer.stop();
      setIsMusicPlaying(false);
      return;
    }
    setIsMusicPlaying(true);
    scoreAudioPlayer.playComposition(comp, {
      onProgress: () => undefined,
      onEnded: () => setIsMusicPlaying(false),
    });
    notify(`Reproduciendo "${comp.titulo}"…`, 'info');
  };

  // Sincronizar el simulador con la música vinculada
  useEffect(() => {
    if (!musicSync || !linkedComposition) return;
    if (isPlaying) {
      scoreAudioPlayer.playComposition(linkedComposition, {
        onProgress: () => undefined,
        onEnded: () => setIsMusicPlaying(false),
      });
      setIsMusicPlaying(true);
    } else {
      scoreAudioPlayer.stop();
      setIsMusicPlaying(false);
    }
  }, [isPlaying, musicSync, linkedComposition]);

  // Geometric transformations (Rotate, Mirror H/V, Scale)
  const transformCurrentPositions = (
    fn: (p: PosicionIntegrante) => { x: number; y: number }
  ) => {
    setWorkingCor((prev) => ({
      ...prev,
      escenas: prev.escenas.map((esc, idx) =>
        idx === activeSceneIdx
          ? {
              ...esc,
              posiciones: esc.posiciones.map((p) => {
                if (
                  selectedSectionFilter !== 'todas' &&
                  p.seccion !== selectedSectionFilter
                ) {
                  return p;
                }
                const next = fn(p);
                return {
                  ...p,
                  x: Number(Math.max(3, Math.min(97, next.x)).toFixed(2)),
                  y: Number(Math.max(5, Math.min(95, next.y)).toFixed(2)),
                };
              }),
            }
          : esc
      ),
    }));
  };
  const handleRotateFormation = (deg: number) => {
    const rad = (deg * Math.PI) / 180;
    transformCurrentPositions((p) => {
      const dx = p.x - 50;
      const dy = p.y - 50;
      return {
        x: 50 + dx * Math.cos(rad) - dy * Math.sin(rad),
        y: 50 + dx * Math.sin(rad) + dy * Math.cos(rad),
      };
    });
  };
  const handleScaleFormation = (factor: number) => {
    transformCurrentPositions((p) => ({
      x: 50 + (p.x - 50) * factor,
      y: 50 + (p.y - 50) * factor,
    }));
  };
  const handleMirrorHorizontal = () => {
    transformCurrentPositions((p) => ({ x: 100 - p.x, y: p.y }));
  };
  const handleMirrorVertical = () => {
    transformCurrentPositions((p) => ({ x: p.x, y: 100 - p.y }));
  };
  // Timeline Scene operations
  const handleAddScene = () => {
    const lastScene = scenes[scenes.length - 1];
    const nextOrder = scenes.length + 1;
    const newScene: EscenaCoreografia = {
      id: `esc-${Date.now()}`,
      orden: nextOrder,
      nombre: `Escena ${nextOrder}: Nueva Transición`,
      conteos: 16,
      compasInicio: (lastScene?.compasFin || 0) + 1,
      compasFin: (lastScene?.compasFin || 0) + 4,
      formacion: 'personalizada',
      notas: 'Indicación musical y visual para esta escena.',
      posiciones: JSON.parse(JSON.stringify(lastScene?.posiciones || [])),
    };
    const nextScenes = [...scenes, newScene];
    setWorkingCor((prev) => ({ ...prev, escenas: nextScenes }));
    setActiveSceneIdx(nextScenes.length - 1);
    notify(`Escena ${nextOrder} agregada a la línea de tiempo.`, 'exito');
  };
  const handleDuplicateScene = (idx: number) => {
    const orig = scenes[idx];
    if (!orig) return;
    const copy: EscenaCoreografia = {
      ...JSON.parse(JSON.stringify(orig)),
      id: `esc-${Date.now()}`,
      nombre: `${orig.nombre} (Copia)`,
    };
    const nextScenes = [
      ...scenes.slice(0, idx + 1),
      copy,
      ...scenes.slice(idx + 1),
    ].map((s, i) => ({ ...s, orden: i + 1 }));
    setWorkingCor((prev) => ({ ...prev, escenas: nextScenes }));
    setActiveSceneIdx(idx + 1);
    notify(`Escena duplicada correctamente.`, 'info');
  };
  const handleDeleteScene = (idx: number) => {
    if (scenes.length <= 1) {
      notify('La coreografía debe tener al menos 1 escena.', 'alerta');
      return;
    }
    const nextScenes = scenes
      .filter((_, i) => i !== idx)
      .map((s, i) => ({ ...s, orden: i + 1 }));
    setWorkingCor((prev) => ({ ...prev, escenas: nextScenes }));
    setActiveSceneIdx(Math.max(0, idx - 1));
    notify('Escena eliminada de la línea de tiempo.', 'info');
  };
  const handleMoveSceneOrder = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= scenes.length) return;
    const copy = [...scenes];
    const [removed] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, removed);
    const reordered = copy.map((s, i) => ({ ...s, orden: i + 1 }));
    setWorkingCor((prev) => ({ ...prev, escenas: reordered }));
    setActiveSceneIdx(targetIdx);
  };
  // Add new member to all scenes
  const handleAddMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberForm.nombre.trim() || !newMemberForm.numero.trim()) return;
    const newId = `m-${Date.now()}`;
    const newPos: PosicionIntegrante = {
      integranteId: newId,
      numero: newMemberForm.numero.toUpperCase(),
      nombre: newMemberForm.nombre.trim(),
      instrumento: newMemberForm.instrumento,
      seccion: newMemberForm.seccion,
      color: SECTION_COLORS[newMemberForm.seccion],
      x: 50,
      y: 50,
      orientacion: 180,
      trayectoriaTipo: 'recta',
      curvatura: 0,
    };
    setWorkingCor((prev) => ({
      ...prev,
      escenas: prev.escenas.map((esc) => ({
        ...esc,
        posiciones: [...esc.posiciones, { ...newPos }],
      })),
    }));
    setSelectedMemberId(newId);
    setShowAddMemberModal(false);
    notify(`Integrante ${newPos.numero} (${newPos.nombre}) agregado al campo.`, 'exito');
  };
  // Sync members from band roster
  const handleSyncBandStudents = () => {
    const bandStudents = db.estudiantes.filter(
      (e) => e.bandaId === workingCor.bandaId && e.estado === 'Activo'
    );
    if (bandStudents.length === 0) {
      notify('No hay estudiantes activos en esta banda para sincronizar.', 'alerta');
      return;
    }
    const existingCodes = new Set(currentScene.posiciones.map((p) => p.numero));
    const missing = bandStudents.filter(
      (s) => !existingCodes.has(s.numeroIntegrante.replace('-', ''))
    );
    if (missing.length === 0) {
      notify('Todos los estudiantes activos de la banda ya están en el campo.', 'info');
      return;
    }
    const addedPositions: PosicionIntegrante[] = missing.map((est, i) => ({
      integranteId: `m-sync-${est.id}`,
      estudianteId: est.id,
      numero: est.numeroIntegrante.replace('-', ''),
      nombre: est.nombreCompleto,
      instrumento: est.instrumento,
      seccion: est.seccion,
      color: SECTION_COLORS[est.seccion],
      x: 25 + ((i * 8) % 50),
      y: 35 + Math.floor(i / 6) * 12,
      orientacion: 180,
      trayectoriaTipo: 'recta',
      curvatura: 0,
    }));
    setWorkingCor((prev) => ({
      ...prev,
      escenas: prev.escenas.map((esc) => ({
        ...esc,
        posiciones: [...esc.posiciones, ...addedPositions],
      })),
    }));
    notify(`Se sincronizaron ${addedPositions.length} estudiantes adicionales al campo.`, 'exito');
  };
  // Create brand new choreography project
  const handleCreateNewChoreography = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCorName.trim()) return;
    const baseTemplate = workingCor.escenas[0]?.posiciones || [];
    const created: Coreografia = {
      id: `cor-${Date.now()}`,
      bandaId: workingCor.bandaId || db.bandas[0].id,
      nombre: newCorName.trim(),
      descripcion: 'Proyecto de coreografía diseñado en MARCHCORE.',
      tipoCampo: 'futbol',
      anchoPersonalizado: 100,
      altoPersonalizado: 53.33,
      bpm: 120,
      compas: '4/4',
      actualizadoEn: new Date().toLocaleString('es-ES'),
      autor: 'Instructor MBM',
      escenas: [
        {
          id: `esc-${Date.now()}-1`,
          orden: 1,
          nombre: 'Escena 1: Formación Inicial',
          conteos: 16,
          compasInicio: 1,
          compasFin: 4,
          formacion: 'rectangulo',
          notas: 'Posición inicial de apertura.',
          posiciones: applyFormationToPositions(baseTemplate, 'rectangulo'),
        },
        {
          id: `esc-${Date.now()}-2`,
          orden: 2,
          nombre: 'Escena 2: Desarrollo en Círculo',
          conteos: 16,
          compasInicio: 5,
          compasFin: 8,
          formacion: 'circulo',
          notas: 'Transición a círculo central.',
          posiciones: applyFormationToPositions(baseTemplate, 'circulo'),
        },
      ],
    };
    saveCoreografia(created);
    setSelectedCorId(created.id);
    setWorkingCor(created);
    setActiveSceneIdx(0);
    setShowNewCorModal(false);
    setNewCorName('');
  };
  const selectedMember = useMemo(() => {
    return (
      displayedPositions.find((p) => p.integranteId === selectedMemberId) ||
      displayedPositions[0] ||
      null
    );
  }, [displayedPositions, selectedMemberId]);
  const selectedMemberPrevPos = useMemo(() => {
    if (!selectedMember || !previousScene) return null;
    return (
      previousScene.posiciones.find(
        (p) => p.integranteId === selectedMember.integranteId
      ) || null
    );
  }, [selectedMember, previousScene]);
  const movementMetrics = useMemo(() => {
    if (!selectedMember) return null;
    const start = selectedMemberPrevPos || selectedMember;
    return calculateMovementMetrics(
      start,
      selectedMember,
      currentScene.conteos,
      workingCor.bpm
    );
  }, [selectedMember, selectedMemberPrevPos, currentScene.conteos, workingCor.bpm]);
  // Simulator metrics (Current Count, Elapsed Seconds, Total Counts)
  const totalCountsAllScenes = useMemo(() => {
    return scenes.slice(1).reduce((acc, s) => acc + (s.conteos || 16), 0) || 16;
  }, [scenes]);
  const currentSimulatedCountInfo = useMemo(() => {
    const transIdx = Math.min(scenes.length - 2, Math.max(0, Math.floor(simSceneFloat)));
    const targetScene = scenes[transIdx + 1] || currentScene;
    const localProgress = isPlaying || simProgress > 0 ? simSceneFloat - transIdx : 0;
    const currentCount = Math.min(
      targetScene.conteos,
      Math.max(1, Math.ceil(localProgress * targetScene.conteos))
    );
    const totalElapsedCounts =
      scenes.slice(1, transIdx + 1).reduce((a, b) => a + b.conteos, 0) +
      localProgress * (targetScene.conteos || 16);
    const elapsedSeconds = ((totalElapsedCounts / Math.max(40, workingCor.bpm)) * 60).toFixed(1);
    return {
      currentCount: isPlaying || simProgress > 0 ? currentCount : currentScene.conteos,
      sceneTotalCounts: targetScene.conteos || 16,
      elapsedSeconds,
    };
  }, [simSceneFloat, scenes, currentScene, isPlaying, simProgress, workingCor.bpm]);
  const activeBandaName =
    db.bandas.find((b) => b.id === workingCor.bandaId)?.nombre || 'Banda Principal';
  return (
    <div className="space-y-4 overflow-x-hidden min-w-0">
      {/* Top Studio Header & Project Controls */}
      <div className="bg-[#0A1628] border border-sky-500/30 rounded-2xl p-3.5 sm:p-4 shadow-xl min-w-0">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 min-w-0">
          <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-sky-400 to-blue-700 flex items-center justify-center text-slate-950 shadow-lg shadow-sky-500/25 shrink-0">
              <Compass className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400 truncate">
                  Estudio de Coreografías
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shrink-0">
                  8-to-5 Activo
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-1 min-w-0">
                <select
                  value={selectedCorId}
                  onChange={(e) => handleSelectCoreografia(e.target.value)}
                  className="w-full sm:w-auto max-w-full min-w-0 truncate bg-[#060D1A] border border-slate-700 hover:border-sky-400 rounded-xl px-3 py-1.5 text-sm font-extrabold text-white focus:outline-none"
                >
                  {db.coreografias.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
                <span className="text-xs text-slate-400">
                  {workingCor.escenas.length} escenas • {currentScene.posiciones.length} integrantes
                </span>
              </div>
            </div>
          </div>
          {/* Project Actions & Exports */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => saveCoreografia(workingCor)}
              className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 shadow-lg shadow-sky-500/20 transition"
            >
              <Save className="w-4 h-4" />
              Guardar Proyecto
            </button>
            <button
              onClick={() => setShowNewCorModal(true)}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs flex items-center gap-1.5 border border-slate-700"
            >
              <Plus className="w-3.5 h-3.5 text-sky-400" />
              Nueva
            </button>
            <button
              onClick={() => {
                const copy = duplicateCoreografia(workingCor.id);
                if (copy) {
                  setSelectedCorId(copy.id);
                  setWorkingCor(copy);
                }
              }}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs flex items-center gap-1.5 border border-slate-700"
              title="Duplicar Coreografía"
            >
              <Copy className="w-3.5 h-3.5 text-amber-400" />
              Duplicar
            </button>
            <button
              onClick={() => {
                exportDrillSceneToPNG(workingCor, currentScene, activeBandaName);
                notify(`Diagrama PNG de "${currentScene.nombre}" descargado.`, 'exito');
              }}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs flex items-center gap-1.5 border border-slate-700"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              Exportar PNG
            </button>
            <button
              onClick={() => exportChoreographyCoordinateSheetPDF(workingCor, activeBandaName)}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs flex items-center gap-1.5 border border-slate-700"
            >
              <FileText className="w-3.5 h-3.5 text-rose-400" />
              Escenas a PDF
            </button>
            <button
              onClick={() => window.print()}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs flex items-center gap-1.5 border border-slate-700"
            >
              <Printer className="w-3.5 h-3.5 text-sky-400" />
              Imprimir
            </button>
            <button
              onClick={() => {
                exportJSONFile(
                  `${workingCor.nombre.toLowerCase().replace(/\s+/g, '_')}_drill.json`,
                  workingCor
                );
                notify('Archivo JSON de posiciones y movimientos exportado.', 'exito');
              }}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-1.5 border border-slate-700"
            >
              JSON
            </button>
            <button
              onClick={() => {
                exportToExcelCSV(
                  `coordenadas_${workingCor.nombre.toLowerCase().replace(/\s+/g, '_')}.csv`,
                  ['Escena', 'Conteos', 'Código', 'Integrante', 'Instrumento', 'Sección', 'Coord X', 'Coord Y', 'Referencia Horizontal','Referencia Vertical'],
                  workingCor.escenas.flatMap((esc) =>
                    esc.posiciones.map((p) => {
                      const c = formatFieldCoordinate(p.x, p.y);
                      return [
                        esc.nombre,
                        esc.conteos,
                        p.numero,
                        p.nombre,
                        p.instrumento,
                        p.seccion,
                        p.x,
                        p.y,
                        c.horizontalLabel,
                        c.verticalLabel,
                      ];
                    })
                  )
                );
                notify('Planilla Excel de coordenadas descargada.', 'exito');
              }}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-1.5 border border-slate-700"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              Coordenadas CSV
            </button>
          </div>
        </div>
        {/* Row 2: Field Settings + Formation Generator Toolbar (8.1 & 8.3) */}
        <div className="mt-4 pt-4 border-t border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs">
          {/* 8.1 Field Type Selector & Tempo */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 bg-[#060D1A] border border-slate-700 rounded-xl px-3 py-1.5 max-w-full min-w-0">
              <span className="text-slate-400 font-semibold shrink-0">Campo:</span>
              <select
                value={workingCor.tipoCampo}
                onChange={(e) =>
                  setWorkingCor((prev) => ({
                    ...prev,
                    tipoCampo: e.target.value as TipoCampo,
                  }))
                }
                className="bg-transparent text-sky-300 font-bold focus:outline-none min-w-0 max-w-full truncate"
              >
                <option value="futbol" className="bg-[#0A1628]">Campo de Fútbol (100 yd)</option>
                <option value="cancha" className="bg-[#0A1628]">Cancha Deportiva / Coliseo Indoor</option>
                <option value="desfile" className="bg-[#0A1628]">Campo de Desfile / Avenida</option>
                <option value="personalizado" className="bg-[#0A1628]">Espacio Personalizado</option>
              </select>
            </div>
            {workingCor.tipoCampo === 'personalizado' && (
              <div className="flex items-center gap-1.5 bg-[#060D1A] border border-slate-700 rounded-xl px-3 py-1.5">
                <span className="text-slate-400">Dimensión (m):</span>
                <input
                  type="number"
                  value={workingCor.anchoPersonalizado}
                  onChange={(e) =>
                    setWorkingCor((p) => ({ ...p, anchoPersonalizado: Number(e.target.value) }))
                  }
                  className="w-14 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-white font-mono"
                />
                <span>×</span>
                <input
                  type="number"
                  value={workingCor.altoPersonalizado}
                  onChange={(e) =>
                    setWorkingCor((p) => ({ ...p, altoPersonalizado: Number(e.target.value) }))
                  }
                  className="w-14 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-white font-mono"
                />
              </div>
            )}
            <div className="flex items-center gap-1.5 bg-[#060D1A] border border-slate-700 rounded-xl px-3 py-1.5">
              <span className="text-slate-400 font-semibold">Tempo:</span>
              <input
                type="number"
                min={60}
                max={200}
                value={workingCor.bpm}
                onChange={(e) =>
                  setWorkingCor((p) => ({ ...p, bpm: Number(e.target.value) || 120 }))
                }
                className="w-14 bg-transparent text-amber-300 font-mono font-bold focus:outline-none"
              />
              <span className="text-slate-400">BPM</span>
            </div>
            <div className="flex items-center gap-1.5 bg-[#060D1A] border border-fuchsia-500/40 rounded-xl px-2.5 py-1.5">
              <Music2 className="w-3.5 h-3.5 text-fuchsia-300" />
              <select
                value={workingCor.composicionId || ''}
                onChange={(e) => handleVincularMusica(e.target.value)}
                title="Composición musical que se interpretará con esta coreografía"
                className="bg-transparent text-fuchsia-200 font-semibold max-w-[180px] focus:outline-none"
              >
                <option value="" className="bg-[#0A1628]">Sin música vinculada</option>
                {composicionesDisponibles.map((c) => (
                  <option key={c.id} value={c.id} className="bg-[#0A1628]">
                    {c.titulo}
                  </option>
                ))}
              </select>
              <button
                onClick={handleEscucharMusica}
                title={isMusicPlaying ? 'Detener la música' : 'Escuchar la música vinculada'}
                className="p-1 rounded bg-fuchsia-500/20 hover:bg-fuchsia-500/40 text-fuchsia-200 transition"
              >
                {isMusicPlaying ? (
                  <CircleStop className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                onClick={() => setShowMusicModal(true)}
                className="px-2 py-1 rounded bg-fuchsia-500/20 hover:bg-fuchsia-500 hover:text-slate-950 text-fuchsia-200 font-bold flex items-center gap-1 transition"
              >
                <Wand2 className="w-3.5 h-3.5" />
                Coreografiar
              </button>
            </div>
            <div className="flex items-center gap-1.5 bg-[#060D1A] border border-slate-700 rounded-xl px-3 py-1.5 max-w-full min-w-0">
              <span className="text-slate-400 font-semibold shrink-0">Aplicar a:</span>
              <select
                value={selectedSectionFilter}
                onChange={(e) => setSelectedSectionFilter(e.target.value)}
                className="bg-transparent text-white font-semibold focus:outline-none min-w-0 max-w-full truncate"
              >
                <option value="todas" className="bg-[#0A1628]">Toda la Banda ({currentScene.posiciones.length})</option>
                <option value="Viento Metal" className="bg-[#0A1628]">Solo Viento Metal</option>
                <option value="Viento Madera" className="bg-[#0A1628]">Solo Viento Madera</option>
                <option value="Batería / Percusión" className="bg-[#0A1628]">Solo Batería / Percusión</option>
                <option value="Guardia de Honor" className="bg-[#0A1628]">Solo Guardia de Honor</option>
              </select>
            </div>
          </div>
          {/* View Toggles */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setShowGrid(!showGrid)}
              className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1 transition ${
                showGrid
                  ? 'bg-sky-500/20 border-sky-400 text-sky-300 font-bold'
                  : 'bg-[#060D1A] border-slate-700 text-slate-400'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              Cuadrícula
            </button>
            <button
              onClick={() => setSnapToGrid(!snapToGrid)}
              className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1 transition ${
                snapToGrid
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 font-bold'
                  : 'bg-[#060D1A] border-slate-700 text-slate-400'
              }`}
              title="Ajustar integrantes automáticamente a pasos 8-a-5"
            >
              Imán 8-a-5
            </button>
            <button
              onClick={() => setShowTrajectories(!showTrajectories)}
              className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1 transition ${
                showTrajectories
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300 font-bold'
                  : 'bg-[#060D1A] border-slate-700 text-slate-400'
              }`}
            >
              <Move className="w-3.5 h-3.5" />
              Trayectorias
            </button>
            <button
              onClick={() => setShowNumbers(!showNumbers)}
              className={`px-2.5 py-1.5 rounded-lg border transition ${
                showNumbers
                  ? 'bg-sky-500/20 border-sky-400 text-sky-300 font-bold'
                  : 'bg-[#060D1A] border-slate-700 text-slate-400'
              }`}
            >
              # Códigos
            </button>
            <button
              onClick={() => setShowNames(!showNames)}
              className={`px-2.5 py-1.5 rounded-lg border transition ${
                showNames
                  ? 'bg-sky-500/20 border-sky-400 text-sky-300 font-bold'
                  : 'bg-[#060D1A] border-slate-700 text-slate-400'
              }`}
            >
              Nombres
            </button>
            <button
              onClick={() => setShowPersons(!showPersons)}
              title="Mostrar a los integrantes como figuras humanas en lugar de puntos"
              className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1 transition ${
                showPersons
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-bold'
                  : 'bg-[#060D1A] border-slate-700 text-slate-400'
              }`}
            >
              <PersonStanding className="w-3.5 h-3.5" />
              Personitas
            </button>
            <button
              onClick={() => setIs3DView(!is3DView)}
              className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1 transition ${
                is3DView
                  ? 'bg-purple-500/25 border-purple-400 text-purple-200 font-bold'
                  : 'bg-[#060D1A] border-slate-700 text-slate-400'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              {is3DView ? 'Vista 3D Tribuna' : 'Vista Superior 2D'}
            </button>
          </div>
        </div>
        {/* 8.3 Automatic Formation Generator Buttons Bar */}
        <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400 mr-1 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              Formaciones:
            </span>
            {[
              { id: 'linea_horizontal', label: '─ Línea Horiz.' },
              { id: 'linea_vertical', label: '│ Línea Vert.' },
              { id: 'diagonal', label: '╱ Diagonal' },
              { id: 'circulo', label: '◯ Círculo' },
              { id: 'semicirculo', label: '⌒ Semicírculo' },
              { id: 'cuadrado', label: '□ Cuadrado' },
              { id: 'rectangulo', label: '▭ Bloque / Rect.' },
              { id: 'flecha', label: '➢ Flecha / Cuña' },
              { id: 'rombo', label: '◇ Rombo' },
              { id: 'estrella', label: '☆ Estrella' },
              { id: 'personalizada', label: '🌀 Espiral' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => handleApplyFormation(f.id as TipoFormacion)}
                className="px-2.5 py-1.5 rounded-lg bg-[#060D1A] hover:bg-sky-500/20 border border-slate-700 hover:border-sky-400 text-slate-200 hover:text-white font-semibold transition"
              >
                {f.label}
              </button>
            ))}
            {/* Letter Formation Generator */}
            <div className="inline-flex items-center bg-[#060D1A] border border-sky-500/40 rounded-lg overflow-hidden">
              <input
                type="text"
                maxLength={3}
                value={letterInput}
                onChange={(e) => setLetterInput(e.target.value.toUpperCase())}
                placeholder="AR"
                className="w-12 px-2 py-1 bg-transparent text-center font-mono font-bold text-sky-300 focus:outline-none"
                title="Escribe hasta 3 letras (A-Z)"
              />
              <button
                onClick={() => handleApplyFormation('letra')}
                className="px-2.5 py-1.5 bg-sky-500/20 hover:bg-sky-500 hover:text-slate-950 text-sky-300 font-bold transition"
              >
                Formar Letra
              </button>
            </div>
            <button
              onClick={() => {
                setCustomStrokes([]);
                setActiveStroke(null);
                setCustomTargetCount(currentScene.posiciones.length);
                setShowCustomFormModal(true);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-violet-500/15 hover:bg-violet-500/30 border border-violet-400/50 text-violet-200 font-bold flex items-center gap-1 transition"
            >
              <PenTool className="w-3.5 h-3.5" />
              Forma libre
            </button>
            <button
              onClick={() => {
                setImageTargetCount(currentScene.posiciones.length);
                setShowImageModal(true);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 font-bold flex items-center gap-1 transition"
            >
              <ScanLine className="w-3.5 h-3.5" />
              Escanear imagen
            </button>
          </div>
          {/* Geometric Transform Tools */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => handleRotateFormation(15)}
              title="Rotar formación +15°"
              className="p-1.5 rounded-lg bg-[#060D1A] hover:bg-slate-800 border border-slate-700 text-slate-300"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleMirrorHorizontal}
              title="Espejar Horizontalmente"
              className="p-1.5 rounded-lg bg-[#060D1A] hover:bg-slate-800 border border-slate-700 text-slate-300"
            >
              <FlipHorizontal className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleMirrorVertical}
              title="Espejar Verticalmente"
              className="p-1.5 rounded-lg bg-[#060D1A] hover:bg-slate-800 border border-slate-700 text-slate-300"
            >
              <FlipVertical className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => handleScaleFormation(1.12)}
              title="Expandir distancia entre integrantes"
              className="p-1.5 rounded-lg bg-[#060D1A] hover:bg-slate-800 border border-slate-700 text-slate-300"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => handleScaleFormation(0.88)}
              title="Compactar distancia entre integrantes"
              className="p-1.5 rounded-lg bg-[#060D1A] hover:bg-slate-800 border border-slate-700 text-slate-300"
            >
              <Minimize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
      {/* Main Workspace: Interactive Field Canvas (Left 8 cols) + Member & Movement Inspector (Right 4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 min-w-0">
        {/* 8.1, 8.2, 8.6 Field Canvas & Simulator */}
        <div className="xl:col-span-8 flex flex-col gap-4 min-w-0">
          <div className="rounded-2xl bg-[#0A1628] border border-slate-800 p-3 sm:p-4 shadow-2xl relative min-w-0">
            {/* Field Top Status Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-300 font-bold">
                  {currentScene.nombre}
                </span>
                <span className="font-mono text-slate-400">
                  Compases {currentScene.compasInicio}–{currentScene.compasFin} • {currentScene.conteos} conteos
                </span>
              </div>
              <div className="font-mono text-[11px] text-sky-300 bg-[#060D1A] px-3 py-1 rounded-lg border border-slate-800">
                {cursorCoords
                  ? formatFieldCoordinate(cursorCoords.x, cursorCoords.y).shortCoord
                  : 'Arrastra cualquier integrante en el campo para editar su posición'}
              </div>
            </div>
            {/* Interactive SVG Field */}
            <div
              className="w-full overflow-hidden rounded-xl border-2 border-sky-500/40 shadow-inner transition-transform duration-500"
              style={{
                transform: is3DView
                  ? 'perspective(1100px) rotateX(24deg) scale(0.96)'
                  : 'none',
              }}
            >
              <svg
                ref={svgRef}
                viewBox="0 0 1000 533"
                onPointerMove={handlePointerMoveField}
                onPointerUp={handlePointerUpField}
                onPointerLeave={handlePointerUpField}
                className="w-full h-auto select-none touch-none cursor-crosshair"
                style={{
                  backgroundColor:
                    workingCor.tipoCampo === 'futbol'
                      ? '#0B2B1E'
                      : workingCor.tipoCampo === 'cancha'
                      ? '#1E293B'
                      : workingCor.tipoCampo === 'desfile'
                      ? '#1F242D'
                      : '#091B32',
                }}
              >
                <defs>
                  <marker
                    id="arrow-traj"
                    markerWidth="6"
                    markerHeight="6"
                    refX="5"
                    refY="3"
                    orient="auto"
                  >
                    <path d="M0,0 L6,3 L0,6 Z" fill="#38BDF8" opacity="0.8" />
                  </marker>
                </defs>
                {/* FIELD MARKINGS BY TYPE */}
                {workingCor.tipoCampo === 'futbol' && (
                  <g>
                    {/* Endzones */}
                    <rect x={0} y={0} width={50} height={533} fill="#071F15" />
                    <rect x={950} y={0} width={50} height={533} fill="#071F15" />
                    {/* Alternating turf stripes */}
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((idx) => (
                      <rect
                        key={idx}
                        x={50 + idx * 100}
                        y={0}
                        width={50}
                        height={533}
                        fill="rgba(255,255,255,0.025)"
                      />
                    ))}
                    {/* Fine 8-to-5 Step Grid */}
                    {showGrid &&
                      Array.from({ length: 40 }).map((_, i) => (
                        <line
                          key={`gx-${i}`}
                          x1={i * 25}
                          y1={0}
                          x2={i * 25}
                          y2={533}
                          stroke="rgba(255,255,255,0.05)"
                          strokeWidth={1}
                        />
                      ))}
                    {showGrid &&
                      Array.from({ length: 22 }).map((_, j) => (
                        <line
                          key={`gy-${j}`}
                          x1={0}
                          y1={j * 25}
                          x2={1000}
                          y2={j * 25}
                          stroke="rgba(255,255,255,0.05)"
                          strokeWidth={1}
                        />
                      ))}
                    {/* Yard lines every 5% (50px) */}
                    {Array.from({ length: 21 }).map((_, idx) => {
                      const x = idx * 50;
                      const is50 = idx === 10;
                      const isTen = idx % 2 === 0;
                      const yardNumber = 50 - Math.abs(10 - idx) * 5;
                      return (
                        <g key={`yd-${idx}`}>
                          <line
                            x1={x}
                            y1={0}
                            x2={x}
                            y2={533}
                            stroke={
                              is50
                                ? 'rgba(56, 189, 248, 0.75)'
                                : isTen
                                ? 'rgba(255,255,255,0.35)'
                                : 'rgba(255,255,255,0.16)'
                            }
                            strokeWidth={is50 ? 3 : isTen ? 1.8 : 1}
                          />
                          {isTen && yardNumber > 0 && (
                            <>
                              <text
                                x={x}
                                y={42}
                                textAnchor="middle"
                                fill="rgba(255,255,255,0.45)"
                                fontSize="22"
                                fontWeight="bold"
                                fontFamily="monospace"
                              >
                                {yardNumber}
                              </text>
                              <text
                                x={x}
                                y={506}
                                textAnchor="middle"
                                fill="rgba(255,255,255,0.45)"
                                fontSize="22"
                                fontWeight="bold"
                                fontFamily="monospace"
                              >
                                {yardNumber}
                              </text>
                            </>
                          )}
                        </g>
                      );
                    })}
                    {/* Back Hash (y=35% -> 186px) & Front Hash (y=65% -> 346px) */}
                    <line
                      x1={50}
                      y1={186}
                      x2={950}
                      y2={186}
                      stroke="rgba(56, 189, 248, 0.5)"
                      strokeWidth={2}
                      strokeDasharray="8 8"
                    />
                    <line
                      x1={50}
                      y1={346}
                      x2={950}
                      y2={346}
                      stroke="rgba(56, 189, 248, 0.5)"
                      strokeWidth={2}
                      strokeDasharray="8 8"
                    />
                  </g>
                )}
                {workingCor.tipoCampo === 'cancha' && (
                  <g>
                    <rect
                      x={40}
                      y={30}
                      width={920}
                      height={473}
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth={3}
                    />
                    <line
                      x1={500}
                      y1={30}
                      x2={500}
                      y2={503}
                      stroke="rgba(56,189,248,0.6)"
                      strokeWidth={2}
                    />
                    <circle
                      cx={500}
                      cy={266}
                      r={75}
                      fill="none"
                      stroke="rgba(56,189,248,0.6)"
                      strokeWidth={2}
                    />
                    {showGrid &&
                      Array.from({ length: 20 }).map((_, i) => (
                        <line
                          key={i}
                          x1={i * 50}
                          y1={0}
                          x2={i * 50}
                          y2={533}
                          stroke="rgba(255,255,255,0.08)"
                        />
                      ))}
                  </g>
                )}
                {workingCor.tipoCampo === 'desfile' && (
                  <g>
                    {/* Sidewalks */}
                    <rect x={0} y={0} width={1000} height={85} fill="#0F172A" />
                    <rect x={0} y={448} width={1000} height={85} fill="#0F172A" />
                    <line
                      x1={0}
                      y1={85}
                      x2={1000}
                      y2={85}
                      stroke="#F59E0B"
                      strokeWidth={3}
                    />
                    <line
                      x1={0}
                      y1={448}
                      x2={1000}
                      y2={448}
                      stroke="#F59E0B"
                      strokeWidth={3}
                    />
                    {/* Center avenue dashed line */}
                    <line
                      x1={0}
                      y1={266}
                      x2={1000}
                      y2={266}
                      stroke="rgba(255,255,255,0.45)"
                      strokeWidth={3}
                      strokeDasharray="22 16"
                    />
                    <text
                      x={500}
                      y={48}
                      textAnchor="middle"
                      fill="#FACC15"
                      fontSize="16"
                      fontWeight="bold"
                    >
                      ★ PALCO OFICIAL DE AUTORIDADES Y JURADO CALIFICADOR ★
                    </text>
                  </g>
                )}
                {workingCor.tipoCampo === 'personalizado' && (
                  <g>
                    {Array.from({ length: 20 }).map((_, i) => (
                      <line
                        key={`px-${i}`}
                        x1={i * 50}
                        y1={0}
                        x2={i * 50}
                        y2={533}
                        stroke="rgba(56,189,248,0.15)"
                      />
                    ))}
                    {Array.from({ length: 11 }).map((_, j) => (
                      <line
                        key={`py-${j}`}
                        x1={0}
                        y1={j * 50}
                        x2={1000}
                        y2={j * 50}
                        stroke="rgba(56,189,248,0.15)"
                      />
                    ))}
                    <line x1={500} y1={0} x2={500} y2={533} stroke="#38BDF8" strokeWidth={2} />
                    <line x1={0} y1={266} x2={1000} y2={266} stroke="#38BDF8" strokeWidth={2} />
                  </g>
                )}
                {/* Director Podium Indicator at Bottom Center (Yarda 50 Front Sideline) */}
                <g transform="translate(455, 512)">
                  <rect
                    width={90}
                    height={19}
                    rx={5}
                    fill="#0EA5E9"
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                  />
                  <text
                    x={45}
                    y={13}
                    textAnchor="middle"
                    fill="#060D1A"
                    fontSize="10"
                    fontWeight="bold"
                  >
                    PODIO DIRECTOR
                  </text>
                </g>
                {/* 8.4 TRAJECTORY LINES (From Previous Scene -> Current Scene) */}
                {showTrajectories &&
                  previousScene &&
                  currentScene.posiciones.map((endPos) => {
                    const startPos = previousScene.posiciones.find(
                      (p) => p.integranteId === endPos.integranteId
                    );
                    if (!startPos) return null;
                    const x1 = startPos.x * 10;
                    const y1 = (startPos.y / 100) * 533;
                    const x2 = endPos.x * 10;
                    const y2 = (endPos.y / 100) * 533;
                    if (Math.hypot(x2 - x1, y2 - y1) < 3) return null;
                    const isSelected = selectedMember?.integranteId === endPos.integranteId;
                    const trajType = endPos.trayectoriaTipo || 'recta';
                    const curv =
                      endPos.curvatura ??
                      (trajType === 'curva_horario'
                        ? 14
                        : trajType === 'curva_antihorario'
                        ? -14
                        : 0);
                    let pathD = `M ${x1} ${y1} L ${x2} ${y2}`;
                    if (trajType !== 'recta' && Math.abs(curv) > 0.1) {
                      const mx = (x1 + x2) / 2;
                      const my = (y1 + y2) / 2;
                      const dx = x2 - x1;
                      const dy = y2 - y1;
                      const len = Math.hypot(dx, dy) || 1;
                      const cx = mx + (-dy / len) * (curv * 6);
                      const cy = my + (dx / len) * (curv * 6);
                      pathD = `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
                    }
                    return (
                      <g key={`traj-${endPos.integranteId}`}>
                        {/* Ghost starting position dot */}
                        <circle
                          cx={x1}
                          cy={y1}
                          r={isSelected ? 6 : 3.5}
                          fill="none"
                          stroke={isSelected ? '#FACC15' : 'rgba(255,255,255,0.35)'}
                          strokeWidth={1.5}
                        />
                        <path
                          d={pathD}
                          fill="none"
                          stroke={isSelected ? '#FACC15' : 'rgba(56, 189, 248, 0.5)'}
                          strokeWidth={isSelected ? 3 : 1.5}
                          strokeDasharray={isSelected ? 'none' : '5 4'}
                          markerEnd="url(#arrow-traj)"
                        />
                      </g>
                    );
                  })}
                {/* 8.2 FIELD PERFORMERS (Draggable Member Nodes) */}
                {displayedPositions.map((pos) => {
                  const cx = pos.x * 10;
                  const cy = (pos.y / 100) * 533;
                  const isSelected = selectedMember?.integranteId === pos.integranteId;
                  const dimmed =
                    selectedSectionFilter !== 'todas' &&
                    pos.seccion !== selectedSectionFilter;
                  return (
                    <g
                      key={pos.integranteId}
                      transform={`translate(${cx}, ${cy})`}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setSelectedMemberId(pos.integranteId);
                        if (!isPlaying && currentPermissions.editarCoreografias) {
                          draggingMemberRef.current = pos.integranteId;
                        }
                      }}
                      className="cursor-grab active:cursor-grabbing"
                      opacity={dimmed ? 0.3 : 1}
                    >
                      {/* Selection Pulse Halo */}
                      {isSelected && (
                        <circle
                          r={20}
                          fill="none"
                          stroke="#FACC15"
                          strokeWidth={2.5}
                          strokeDasharray="4 3"
                        />
                      )}
                      {showPersons ? (
                        <g transform={`rotate(${pos.orientacion || 0}) scale(1.18)`}>
                          <PersonaSimbolo
                            color={pos.color}
                            selected={isSelected}
                            seccion={pos.seccion}
                          />
                        </g>
                      ) : (
                        <>
                          {/* Direction Indicator Wedge */}
                          <polygon
                            points="-5,12 5,12 0,19"
                            fill={pos.color}
                            stroke="#060D1A"
                            strokeWidth={1}
                          />
                          {/* Performer Circle */}
                          <circle
                            r={13}
                            fill={pos.color}
                            stroke={isSelected ? '#FACC15' : '#FFFFFF'}
                            strokeWidth={isSelected ? 3 : 2}
                          />
                        </>
                      )}
                      {/* Member Code */}
                      {showNumbers && (
                        <text
                          y={showPersons ? 22 : 4}
                          textAnchor="middle"
                          fill={showPersons ? '#F8FAFC' : '#060D1A'}
                          stroke={showPersons ? 'rgba(2,6,23,0.85)' : 'none'}
                          strokeWidth={showPersons ? 2.6 : 0}
                          paintOrder="stroke"
                          fontSize="10"
                          fontWeight="900"
                          fontFamily="monospace"
                        >
                          {pos.numero}
                        </text>
                      )}
                      {/* Optional Member Name Label */}
                      {showNames && (
                        <g transform="translate(0, -18)">
                          <rect
                            x={-38}
                            y={-11}
                            width={76}
                            height={14}
                            rx={4}
                            fill="rgba(6, 13, 26, 0.85)"
                          />
                          <text
                            y={-1}
                            textAnchor="middle"
                            fill="#F8FAFC"
                            fontSize="9"
                            fontWeight="bold"
                          >
                            {pos.nombre.split(' ')[0]}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
            {/* 8.6 SIMULATOR & PLAYBACK TRANSPORT BAR */}
            <div className="mt-4 p-4 rounded-xl bg-[#060D1A] border border-slate-800 flex flex-col lg:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setIsPlaying(false);
                    setActiveSceneIdx(0);
                    setSimSceneFloat(0);
                    setSimProgress(0);
                  }}
                  title="Reiniciar al inicio de la coreografía"
                  className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    setIsPlaying(false);
                    const prev = Math.max(0, activeSceneIdx - 1);
                    setActiveSceneIdx(prev);
                    setSimSceneFloat(Math.max(0, prev - 1));
                    setSimProgress(0);
                  }}
                  title="Escena Anterior"
                  className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    if (!isPlaying && simSceneFloat >= scenes.length - 1) {
                      setSimSceneFloat(0);
                      setActiveSceneIdx(0);
                    }
                    setIsPlaying(!isPlaying);
                  }}
                  className={`px-5 py-2.5 rounded-xl font-extrabold text-xs flex items-center gap-2 shadow-lg transition ${                    isPlaying                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'                      : 'bg-sky-500 hover:bg-sky-400 text-slate-950'                  }`}
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-4 h-4 fill-slate-950" />
                      Pausar Simulación
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-slate-950" />
                      Simular Coreografía
                    </>
                  )}
                </button>
                <button
                  onClick={() => {
                    setIsPlaying(false);
                    const next = Math.min(scenes.length - 1, activeSceneIdx + 1);
                    setActiveSceneIdx(next);
                    setSimSceneFloat(Math.max(0, next - 1));
                    setSimProgress(0);
                  }}
                  title="Escena Siguiente"
                  className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  title="Activar/Desactivar Metrónomo Sonoro durante la simulación"
                  className={`p-2.5 rounded-xl border transition ${
                    soundEnabled
                      ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                      : 'bg-slate-900 border-slate-800 text-slate-500'
                  }`}
                >
                  {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
              </div>
              {/* Scrubber & Digital Counter Display */}
              <div className="flex-1 w-full lg:w-auto flex flex-col gap-1.5 px-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-sky-400 font-bold">
                    CONTEO: {currentSimulatedCountInfo.currentCount} / {currentSimulatedCountInfo.sceneTotalCounts}
                  </span>
                  <span className="text-amber-300 font-bold">
                    TIEMPO: {currentSimulatedCountInfo.elapsedSeconds}s ({totalCountsAllScenes} conteos totales)
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, scenes.length - 1)}
                  step={0.01}
                  value={simSceneFloat}
                  onChange={(e) => {
                    setIsPlaying(false);
                    const val = Number(e.target.value);
                    setSimSceneFloat(val);
                    const idx = Math.min(scenes.length - 1, Math.ceil(val));
                    setActiveSceneIdx(idx);
                    setSimProgress(val - Math.floor(val));
                  }}
                  className="w-full accent-sky-400 cursor-pointer"
                />
              </div>
              {/* Speed Selector */}
              <div className="flex items-center gap-1 text-xs">
                <span className="text-slate-400 mr-1">Velocidad:</span>
                {[0.5, 1, 1.5, 2].map((spd) => (
                  <button
                    key={spd}
                    onClick={() => setPlaybackSpeed(spd)}
                    className={`px-2.5 py-1 rounded-lg font-mono font-bold transition ${
                      playbackSpeed === spd
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>
          </div>
          {/* 8.5 TIMELINE OF SCENES (Línea de Tiempo de Escenas) */}
          <div className="rounded-2xl bg-[#0A1628] border border-slate-800 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-extrabold text-white">
                  8.5 Línea de Tiempo de Escenas y Cambios de Formación
                </h3>
                <p className="text-xs text-slate-400">
                  Selecciona una escena para editar sus posiciones, conteos o duplicar/reordenar transiciones
                </p>
              </div>
              <button
                onClick={handleAddScene}
                className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Agregar Nueva Escena
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {scenes.map((esc, idx) => {
                const isActive = idx === activeSceneIdx;
                return (
                  <div
                    key={esc.id}
                    onClick={() => {
                      setIsPlaying(false);
                      setActiveSceneIdx(idx);
                      setSimSceneFloat(Math.max(0, idx - 1));
                      setSimProgress(0);
                    }}
                    className={`cursor-pointer rounded-xl p-3.5 border transition flex flex-col justify-between ${                      isActive                        ? 'bg-sky-500/15 border-sky-400 shadow-md shadow-sky-500/10'                        : 'bg-[#060D1A] border-slate-800 hover:border-slate-700'                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-slate-900 text-sky-400 border border-slate-700">
                          Escena #{idx + 1}
                        </span>
                        <span className="text-[11px] font-mono text-amber-300 font-bold">
                          {esc.conteos} conteos
                        </span>
                      </div>
                      <input
                        type="text"
                        value={esc.nombre}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => {
                          const val = e.target.value;
                          setWorkingCor((prev) => ({
                            ...prev,
                            escenas: prev.escenas.map((s, i) =>
                              i === idx ? { ...s, nombre: val } : s
                            ),
                          }));
                        }}
                        className="w-full bg-transparent text-xs font-bold text-white mt-2 border-b border-transparent focus:border-sky-400 focus:outline-none"
                      />
                      <div className="flex items-center gap-2 mt-2 text-[11px] text-slate-400">
                        <span>Conteos:</span>
                        <input
                          type="number"
                          min={4}
                          max={128}
                          step={4}
                          value={esc.conteos}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 16;
                            setWorkingCor((prev) => ({
                              ...prev,
                              escenas: prev.escenas.map((s, i) =>
                                i === idx ? { ...s, conteos: val } : s
                              ),
                            }));
                          }}
                          className="w-14 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-white font-mono"
                        />
                      </div>
                    </div>
                    <div
                      className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleMoveSceneOrder(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-300"
                          title="Mover escena a la izquierda"
                        >
                          <ArrowLeft className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => handleMoveSceneOrder(idx, 1)}
                          disabled={idx === scenes.length - 1}
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-300"
                          title="Mover escena a la derecha"
                        >
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleDuplicateScene(idx)}
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-sky-400"
                          title="Duplicar esta escena"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => handleDeleteScene(idx)}
                          className="p-1 rounded bg-slate-800 hover:bg-rose-500/20 text-rose-400"
                          title="Eliminar esta escena"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        {/* Right Column (4 cols): 8.2 Integrantes & 8.4 Movimientos Inspector */}
        <div className="xl:col-span-4 space-y-4">
          {/* Selected Member Movement & Trajectory Inspector */}
          <div className="rounded-2xl bg-[#0A1628] border border-slate-800 p-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                  8.4 Inspector de Posición y Movimiento
                </span>
                <h3 className="text-base font-extrabold text-white mt-0.5">
                  {selectedMember ? `${selectedMember.numero} — ${selectedMember.nombre}` : 'Selecciona un integrante'}
                </h3>
              </div>
              {selectedMember && (
                <span
                  className="px-2.5 py-1 rounded-lg text-xs font-mono font-black text-slate-950"
                  style={{ backgroundColor: selectedMember.color }}
                >
                  {selectedMember.numero}
                </span>
              )}
            </div>
            {selectedMember && movementMetrics ? (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-2.5 rounded-xl bg-[#060D1A] border border-slate-800">
                    <span className="text-[10px] text-slate-400 uppercase font-bold">Instrumento</span>
                    <div className="font-bold text-white mt-0.5">{selectedMember.instrumento}</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#060D1A] border border-slate-800">
                    <span className="text-[10px] text-slate-400 uppercase font-bold">Sección</span>
                    <div className="font-bold text-sky-300 mt-0.5">{selectedMember.seccion}</div>
                  </div>
                </div>
                {/* Initial vs Final Position */}
                <div className="p-3.5 rounded-xl bg-[#060D1A] border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-semibold">Posición Inicial (Escena previa):</span>
                    <span className="font-mono text-slate-200">
                      X: {(selectedMemberPrevPos?.x ?? selectedMember.x).toFixed(1)} | Y: {(selectedMemberPrevPos?.y ??selectedMember.y).toFixed(1)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sky-400 font-semibold">Posición Final (Escena actual):</span>
                    <span className="font-mono font-bold text-white">
                      X: {selectedMember.x.toFixed(1)} | Y: {selectedMember.y.toFixed(1)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-slate-800/80 text-[11px] text-slate-300">
                    <div>↔ {formatFieldCoordinate(selectedMember.x, selectedMember.y).horizontalLabel}</div>
                    <div className="text-slate-400 mt-0.5">
                      ↕ {formatFieldCoordinate(selectedMember.x, selectedMember.y).verticalLabel}
                    </div>
                  </div>
                </div>
                {/* Movement Metrics Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-[#060D1A] border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase font-bold">Distancia a Recorrer</div>
                    <div className="text-base font-black text-white mt-0.5">
                      {movementMetrics.steps8to5} pasos (8-a-5)
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {movementMetrics.distanceMeters} m ({movementMetrics.distanceYards} yd)
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#060D1A] border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase font-bold">Tiempo y Conteos</div>
                    <div className="text-base font-black text-amber-300 mt-0.5">
                      {movementMetrics.durationSeconds} seg
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {currentScene.conteos} conteos a {workingCor.bpm} BPM
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#060D1A] border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase font-bold">Dirección Vectorial</div>
                    <div className="text-xs font-bold text-white mt-1">
                      {movementMetrics.directionLabel}
                    </div>
                    <div className="text-[11px] font-mono text-sky-400">
                      Ángulo: {movementMetrics.directionDegrees}°
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#060D1A] border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase font-bold">Tamaño de Paso</div>
                    <div className="text-xs font-extrabold text-emerald-300 mt-1">
                      {movementMetrics.stepSizeRatio}
                    </div>
                    <div className="text-[11px] text-slate-400 capitalize">
                      Exigencia: {movementMetrics.difficulty}
                    </div>
                  </div>
                </div>
                {/* Trajectory Type Selector for this Member */}
                <div className="p-3.5 rounded-xl bg-[#060D1A] border border-slate-800 space-y-2.5">
                  <label className="block font-bold text-slate-300">
                    Trayectoria Individual en esta Escena:
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'recta', label: '─ Recta' },
                        { id: 'curva_horario', label: '↷ Curva A' },
                        { id: 'curva_antihorario', label: '↶ Curva B' },
                      ] as const
                    ).map((tr) => (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => {
                          setWorkingCor((prev) => ({
                            ...prev,
                            escenas: prev.escenas.map((esc, idx) =>
                              idx === activeSceneIdx
                                ? {
                                    ...esc,
                                    posiciones: esc.posiciones.map((p) =>
                                      p.integranteId === selectedMember.integranteId
                                        ? {
                                            ...p,
                                            trayectoriaTipo: tr.id as TipoTrayectoria,
                                            curvatura:
                                              tr.id === 'curva_horario'
                                                ? 16
                                                : tr.id === 'curva_antihorario'
                                                ? -16
                                                : 0,
                                          }
                                        : p
                                    ),
                                  }
                                : esc
                            ),
                          }));
                        }}
                        className={`py-1.5 px-2 rounded-lg font-bold text-[11px] border transition ${
                          (selectedMember.trayectoriaTipo || 'recta') === tr.id
                            ? 'bg-sky-500 text-slate-950 border-sky-400'
                            : 'bg-slate-900 text-slate-300 border-slate-700'
                        }`}
                      >
                        {tr.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
          {/* 8.2 Roster of Performers on Field */}
          <div className="rounded-2xl bg-[#0A1628] border border-slate-800 p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-extrabold text-white">
                  8.2 Integrantes en el Campo ({currentScene.posiciones.length})
                </h3>
                <p className="text-[11px] text-slate-400">
                  Haz clic para inspeccionar o agrega nuevos músicos
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleSyncBandStudents}
                  title="Sincronizar todos los estudiantes activos de la banda"
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 text-[11px] font-bold flex items-center gap-1"
                >
                  <Users className="w-3.5 h-3.5" />
                  Sincronizar
                </button>
                <button
                  onClick={() => setShowAddMemberModal(true)}
                  className="px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11px] font-bold flex items-center gap-1"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Agregar
                </button>
              </div>
            </div>
            {/* Section Color Legend */}
            <div className="flex flex-wrap gap-1.5 mb-3">
              {Object.entries(SECTION_COLORS).map(([sec, col]) => (
                <span
                  key={sec}
                  className="text-[10px] px-2 py-0.5 rounded-full font-semibold flex items-center gap-1 bg-[#060D1A] border border-slate-800 text-slate-300"
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: col }} />
                  {sec}
                </span>
              ))}
            </div>
            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {currentScene.posiciones.map((pos) => {
                const active = selectedMember?.integranteId === pos.integranteId;
                return (
                  <div
                    key={pos.integranteId}
                    onClick={() => setSelectedMemberId(pos.integranteId)}
                    className={`cursor-pointer p-2.5 rounded-xl border text-xs flex items-center justify-between transition ${                      active                        ? 'bg-sky-500/15 border-sky-400'                        : 'bg-[#060D1A] border-slate-800/90 hover:border-slate-700'                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-7 h-7 rounded-lg flex items-center justify-center font-mono font-black text-[11px] text-slate-950 shrink-0"
                        style={{ backgroundColor: pos.color }}
                      >
                        {pos.numero}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">{pos.nombre}</div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {pos.instrumento} • {pos.seccion}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400 shrink-0">
                      ({pos.x.toFixed(0)}, {pos.y.toFixed(0)})
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      {/* Modal: Agregar Integrante al Campo */}
      {/* MODAL: FORMACIÓN DESDE IMAGEN (escáner de formas) */}
      {showImageModal && (
        <div className="fixed inset-0 z-[80] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-emerald-500/40 rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800 sticky top-0 bg-[#0A1628] z-10">
              <h3 className="text-white font-bold flex items-center gap-2">
                <ScanLine className="w-5 h-5 text-emerald-400" />
                Convertir una imagen en formación
              </h3>
              <button
                onClick={() => setShowImageModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 grid md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-2">
                  1. Sube una foto, escudo, dibujo o silueta
                </label>
                <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-emerald-500/40 hover:border-emerald-400 rounded-xl py-8 cursor-pointer bg-[#060D1A]">
                  <Upload className="w-7 h-7 text-emerald-400" />
                  <span className="text-sm text-slate-300 font-semibold">
                    Seleccionar imagen (PNG / JPG)
                  </span>
                  <span className="text-[11px] text-slate-500">
                    La silueta se convierte en la posición de los integrantes
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImageFile(f);
                    }}
                  />
                </label>
                {imagePreviewUrl && (
                  <div className="mt-3 rounded-xl overflow-hidden border border-slate-700 bg-black/40">
                    <img src={imagePreviewUrl} alt="Vista previa" className="w-full max-h-40 object-contain" />
                  </div>
                )}
                <div className="mt-3 space-y-3">
                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>Cantidad de integrantes</span>
                      <span className="font-mono text-emerald-300 font-bold">
                        {imageTargetCount} / {currentScene.posiciones.length}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={Math.max(1, currentScene.posiciones.length)}
                      value={imageTargetCount}
                      onChange={(e) => {
                        const nextCount = Number(e.target.value);
                        setImageTargetCount(nextCount);
                        if (imageData) {
                          setImagePoints(
                            handleProcesarImagen(
                              imageData,
                              imageThreshold,
                              imageInvert,
                              nextCount,
                              false
                            )
                          );
                        }
                      }}
                      className="w-full accent-emerald-400"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>Umbral de detección</span>
                      <span className="font-mono text-emerald-300">{imageThreshold}</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={235}
                      value={imageThreshold}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setImageThreshold(v);
                        if (imageData)
                          setImagePoints(
                            handleProcesarImagen(
                              imageData,
                              v,
                              imageInvert,
                              imageTargetCount,
                              false
                            )
                          );
                      }}
                      className="w-full accent-emerald-400"
                    />
                  </div>
                  <button
                    onClick={() => {
                      const next = !imageInvert;
                      setImageInvert(next);
                      if (imageData)
                        setImagePoints(
                          handleProcesarImagen(
                            imageData,
                            imageThreshold,
                            next,
                            imageTargetCount,
                            false
                          )
                        );
                    }}
                    className={`w-full px-3 py-1.5 rounded-lg border text-xs font-bold transition ${
                      imageInvert
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : 'bg-[#060D1A] border-slate-700 text-slate-300'
                    }`}
                  >
                    {imageInvert ? 'Silueta clara sobre fondo oscuro' : 'Silueta oscura sobre fondo claro'}
                  </button>
                  {imageQualityWarning && (
                    <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <span>{imageQualityWarning}</span>
                    </div>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-2">
                  2. Resultado detectado ({imagePoints.length} integrantes)
                </label>
                <svg viewBox="0 0 100 100" className="w-full rounded-xl border border-slate-700 bg-[#06101F]">
                  <rect x="0" y="0" width="100" height="100" fill="none" stroke="rgba(56,189,248,0.35)" />
                  <line x1="50" y1="0" x2="50" y2="100" stroke="rgba(56,189,248,0.2)" strokeWidth="0.4" />
                  <line x1="0" y1="50" x2="100" y2="50" stroke="rgba(56,189,248,0.2)" strokeWidth="0.4" />
                  {imagePoints.map((p, i) => (
                    <circle key={i} cx={p.x} cy={p.y} r="1.7" fill="#34D399" stroke="#064E3B" strokeWidth="0.4" />
                  ))}
                </svg>
                <p className="text-[11px] text-slate-500 mt-2">
                  Descarta la imagen si no es una silueta clara; también puedes generarla a mano con
                  «Forma libre».
                </p>
                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => setShowImageModal(false)}
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleAplicarImagen}
                    className="flex-1 px-3 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold flex items-center justify-center gap-2"
                  >
                    <ScanLine className="w-4 h-4" />
                    Aplicar formación
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: FORMA LIBRE (dibujo continuo con lápiz para ratón y táctil) */}
      {showCustomFormModal && (
        <div className="fixed inset-0 z-[80] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-violet-500/40 rounded-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800">
              <h3 className="text-white font-bold flex items-center gap-2">
                <PenTool className="w-5 h-5 text-violet-400" />
                Formación libre — dibujo con lápiz
              </h3>
              <button
                onClick={() => setShowCustomFormModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <p className="text-xs text-slate-400">
                  Dibuja libremente con el ratón o el dedo (líneas continuas, curvas o varias
                  figuras). Los puntos verdes muestran cómo quedarán repartidos los integrantes.
                </p>
                <div className="flex items-center gap-3 text-xs">
                  <label className="inline-flex items-center gap-1.5 text-slate-300 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={closeCustomPath}
                      onChange={(e) => setCloseCustomPath(e.target.checked)}
                      className="accent-violet-400"
                    />
                    Cerrar figura
                  </label>
                  <div className="flex items-center gap-1.5 bg-[#060D1A] border border-slate-700 rounded-lg px-2 py-1">
                    <span className="text-slate-400">Integrantes:</span>
                    <input
                      type="number"
                      min={1}
                      max={Math.max(1, currentScene.posiciones.length)}
                      value={customTargetCount}
                      onChange={(e) =>
                        setCustomTargetCount(
                          Math.max(1, Math.min(currentScene.posiciones.length, Number(e.target.value) || 1))
                        )
                      }
                      className="w-12 bg-transparent text-emerald-300 font-mono font-bold focus:outline-none text-center"
                    />
                  </div>
                </div>
              </div>
              <svg
                data-testid="lienzo-forma-libre"
                viewBox="0 0 100 100"
                style={{ touchAction: 'none' }}
                className="w-full h-[300px] sm:h-[340px] rounded-xl border border-slate-700 bg-[#06101F] cursor-crosshair select-none touch-none"
                onPointerDown={(e) => {
                  e.preventDefault();
                  (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId);
                  const box = e.currentTarget.getBoundingClientRect();
                  const x = Number(Math.max(2, Math.min(98, ((e.clientX - box.left) / box.width) * 100)).toFixed(2));
                  const y = Number(Math.max(2, Math.min(98, ((e.clientY - box.top) / box.height) * 100)).toFixed(2));
                  isDrawingCustomRef.current = true;
                  setActiveStroke([{ x, y }]);
                }}
                onPointerMove={(e) => {
                  if (!isDrawingCustomRef.current) return;
                  const box = e.currentTarget.getBoundingClientRect();
                  const x = Number(Math.max(2, Math.min(98, ((e.clientX - box.left) / box.width) * 100)).toFixed(2));
                  const y = Number(Math.max(2, Math.min(98, ((e.clientY - box.top) / box.height) * 100)).toFixed(2));
                  setActiveStroke((prev) => {
                    if (!prev || prev.length === 0) return [{ x, y }];
                    const last = prev[prev.length - 1];
                    if (Math.hypot(x - last.x, y - last.y) < 1.1) return prev;
                    return [...prev, { x, y }];
                  });
                }}
                onPointerUp={() => {
                  if (!isDrawingCustomRef.current) return;
                  isDrawingCustomRef.current = false;
                  setActiveStroke((curr) => {
                    if (curr && curr.length >= 2) {
                      setCustomStrokes((prev) => [...prev, curr]);
                    }
                    return null;
                  });
                }}
                onPointerCancel={() => {
                  isDrawingCustomRef.current = false;
                  setActiveStroke(null);
                }}
              >
                <rect x="0" y="0" width="100" height="100" fill="none" stroke="rgba(56,189,248,0.35)" />
                {[20, 40, 60, 80].map((v) => (
                  <g key={v}>
                    <line x1={v} y1="0" x2={v} y2="100" stroke="rgba(56,189,248,0.12)" strokeWidth="0.3" />
                    <line x1="0" y1={v} x2="100" y2={v} stroke="rgba(56,189,248,0.12)" strokeWidth="0.3" />
                  </g>
                ))}
                {customStrokes.map((stroke, idx) => (
                  <polyline
                    key={`s-${idx}`}
                    fill="none"
                    stroke="rgba(167,139,250,0.85)"
                    strokeWidth="0.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={(closeCustomPath && idx === customStrokes.length - 1 && stroke.length >= 3
                      ? [...stroke, stroke[0]]
                      : stroke
                    )
                      .map((p) => `${p.x},${p.y}`)
                      .join(' ')}
                  />
                ))}
                {activeStroke && activeStroke.length >= 2 && (
                  <polyline
                    fill="none"
                    stroke="#C4B5FD"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={activeStroke.map((p) => `${p.x},${p.y}`).join(' ')}
                  />
                )}
                {customPreviewPoints.map((p, i) => (
                  <circle
                    key={`d-${i}`}
                    cx={p.x}
                    cy={p.y}
                    r="1.35"
                    fill="#34D399"
                    stroke="#064E3B"
                    strokeWidth="0.35"
                  />
                ))}
              </svg>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={() => setCustomStrokes((prev) => prev.slice(0, -1))}
                  disabled={customStrokes.length === 0}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-300 font-semibold text-sm flex items-center gap-1.5"
                >
                  <Undo2 className="w-4 h-4" />
                  Deshacer trazo
                </button>
                <button
                  onClick={() => {
                    setCustomStrokes([]);
                    setActiveStroke(null);
                  }}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-sm"
                >
                  Limpiar lienzo
                </button>
                <div className="flex-1" />
                <button
                  onClick={() => setShowCustomFormModal(false)}
                  className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold text-sm"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleAplicarPuntosLibres}
                  className="px-4 py-2 rounded-xl bg-violet-500 hover:bg-violet-400 text-slate-950 font-bold text-sm flex items-center gap-2"
                >
                  <PenTool className="w-4 h-4" />
                  Aplicar formación ({customPreviewPoints.length})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: COREOGRAFÍA DESDE LA MÚSICA */}
      {showMusicModal && (
        <div className="fixed inset-0 z-[80] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-fuchsia-500/40 rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800">
              <h3 className="text-white font-bold flex items-center gap-2">
                <Music2 className="w-5 h-5 text-fuchsia-400" />
                Coreografía basada en la música
              </h3>
              <button
                onClick={() => setShowMusicModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-1">
                  Obra que se interpretará
                </label>
                <select
                  value={workingCor.composicionId || ''}
                  onChange={(e) => handleVincularMusica(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                >
                  <option value="">— Selecciona una composición —</option>
                  {composicionesDisponibles.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.titulo} ({c.indicacionCompas} · {c.bpm} BPM)
                    </option>
                  ))}
                </select>
              </div>
              {linkedComposition && (
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-[#060D1A] border border-slate-800 py-2">
                    <div className="text-[10px] uppercase text-slate-500">Compases</div>
                    <div className="text-lg font-bold text-white font-mono">
                      {linkedComposition.compases.length}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#060D1A] border border-slate-800 py-2">
                    <div className="text-[10px] uppercase text-slate-500">Cifra</div>
                    <div className="text-lg font-bold text-white font-mono">
                      {linkedComposition.indicacionCompas}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#060D1A] border border-slate-800 py-2">
                    <div className="text-[10px] uppercase text-slate-500">Duración aprox.</div>
                    <div className="text-lg font-bold text-white font-mono">
                      {Math.round(
                        ((linkedComposition.compases.length *
                          getBeatsPerMeasure(linkedComposition.indicacionCompas)) /
                          linkedComposition.bpm) *
                          60
                      )}
                      s
                    </div>
                  </div>
                </div>
              )}
              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-1">
                  Conteos por escena
                </label>
                <div className="flex gap-2">
                  {[4, 8, 16, 32].map((n) => (
                    <button
                      key={n}
                      onClick={() => setCountsPerScene(n)}
                      className={`flex-1 py-2 rounded-xl border font-bold text-sm transition ${
                        countsPerScene === n
                          ? 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-100'
                          : 'bg-[#060D1A] border-slate-700 text-slate-400'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={musicSync}
                  onChange={(e) => setMusicSync(e.target.checked)}
                  className="accent-fuchsia-400"
                />
                Reproducir la música al iniciar el simulador
              </label>
              <div className="flex gap-2 pt-1">
                <button
                  onClick={handleEscucharMusica}
                  className="flex-1 px-3 py-2 rounded-xl bg-[#060D1A] border border-fuchsia-500/40 text-fuchsia-200 font-bold flex items-center justify-center gap-2"
                >
                  {isMusicPlaying ? <CircleStop className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {isMusicPlaying ? 'Detener' : 'Escuchar'}
                </button>
                <button
                  onClick={() => {
                    handleGenerarDesdeMusica();
                    setShowMusicModal(false);
                  }}
                  className="flex-[2] px-3 py-2 rounded-xl bg-fuchsia-500 text-slate-950 font-bold flex items-center justify-center gap-2"
                >
                  <Wand2 className="w-4 h-4" />
                  Generar escenas desde la música
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showAddMemberModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <h3 className="text-base font-extrabold text-white">
                Agregar Integrante al Campo de Coreografía
              </h3>
              <button
                onClick={() => setShowAddMemberModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddMemberSubmit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Código / Número *
                  </label>
                  <input
                    type="text"
                    required
                    value={newMemberForm.numero}
                    onChange={(e) =>
                      setNewMemberForm({ ...newMemberForm, numero: e.target.value })
                    }
                    placeholder="Ej. T4, S3"
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Sección *</label>
                  <select
                    value={newMemberForm.seccion}
                    onChange={(e) =>
                      setNewMemberForm({
                        ...newMemberForm,
                        seccion: e.target.value as SeccionBanda,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                  >
                    {Object.keys(SECTION_COLORS).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Nombre del Estudiante *</label>
                <input
                  type="text"
                  required
                  value={newMemberForm.nombre}
                  onChange={(e) =>
                    setNewMemberForm({ ...newMemberForm, nombre: e.target.value })
                  }
                  placeholder="Nombre y Apellido"
                  className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Instrumento *</label>
                <input
                  type="text"
                  required
                  value={newMemberForm.instrumento}
                  onChange={(e) =>
                    setNewMemberForm({ ...newMemberForm, instrumento: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddMemberModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 font-bold"
                >
                  Agregar al Campo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal: Nueva Coreografía */}
      {showNewCorModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-base font-extrabold text-white mb-2">
              Crear Nuevo Proyecto de Coreografía
            </h3>
            <form onSubmit={handleCreateNewChoreography} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Nombre de la Coreografía *
                </label>
                <input
                  type="text"
                  required
                  value={newCorName}
                  onChange={(e) => setNewCorName(e.target.value)}
                  placeholder="Ej. Show Gala Aniversario 2026"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-white"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewCorModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 font-bold"
                >
                  Crear Proyecto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
