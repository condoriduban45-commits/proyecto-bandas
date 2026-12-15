import { PosicionIntegrante, SeccionBanda, TipoFormacion } from '../types';
export const SECTION_COLORS: Record<SeccionBanda, string> = {
  'Viento Metal': '#38BDF8',          // Celeste brillante
  'Viento Madera': '#34D399',         // Esmeralda
  'Batería / Percusión': '#F59E0B',   // Ámbar / Dorado
  'Ensamble Pit': '#A78BFA',          // Violeta
  'Guardia de Honor': '#F43F5E',      // Coral / Rosa
  'Bastoneras / Dirección': '#FACC15' // Oro brillante
};
// Map letters A-Z as normalized point segments in [0..1, 0..1]
const LETTER_PATHS: Record<string, Array<[number, number, number, number]>> = {
  A: [[0.15, 0.85, 0.5, 0.15], [0.5, 0.15, 0.85, 0.85], [0.28, 0.58, 0.72, 0.58]],
  B: [[0.22, 0.15, 0.22, 0.85], [0.22, 0.15, 0.72, 0.25], [0.72, 0.25, 0.22, 0.5], [0.22, 0.5, 0.75, 0.65], [0.75, 0.65, 0.22, 0.85]],
  C: [[0.78, 0.22, 0.35, 0.15], [0.35, 0.15, 0.2, 0.5], [0.2, 0.5, 0.35, 0.85], [0.35, 0.85, 0.78, 0.78]],
  D: [[0.22, 0.15, 0.22, 0.85], [0.22, 0.15, 0.68, 0.28], [0.68, 0.28, 0.78, 0.5], [0.78, 0.5, 0.68, 0.72], [0.68, 0.72, 0.22, 0.85]],
  E: [[0.25, 0.15, 0.25, 0.85], [0.25, 0.15, 0.78, 0.15], [0.25, 0.5, 0.68, 0.5], [0.25, 0.85, 0.78, 0.85]],
  F: [[0.25, 0.15, 0.25, 0.85], [0.25, 0.15, 0.78, 0.15], [0.25, 0.5, 0.68, 0.5]],
  G: [[0.78, 0.22, 0.3, 0.18], [0.3, 0.18, 0.2, 0.5], [0.2, 0.5, 0.3, 0.82], [0.3, 0.82, 0.78, 0.82], [0.78, 0.82, 0.78, 0.52], [0.78, 0.52,0.52, 0.52]],
  H: [[0.22, 0.15, 0.22, 0.85], [0.78, 0.15, 0.78, 0.85], [0.22, 0.5, 0.78, 0.5]],
  I: [[0.3, 0.15, 0.7, 0.15], [0.5, 0.15, 0.5, 0.85], [0.3, 0.85, 0.7, 0.85]],
  J: [[0.3, 0.15, 0.75, 0.15], [0.6, 0.15, 0.6, 0.72], [0.6, 0.72, 0.4, 0.85], [0.4, 0.85, 0.22, 0.7]],
  K: [[0.24, 0.15, 0.24, 0.85], [0.76, 0.15, 0.24, 0.5], [0.24, 0.5, 0.78, 0.85]],
  L: [[0.25, 0.15, 0.25, 0.85], [0.25, 0.85, 0.78, 0.85]],
  M: [[0.16, 0.85, 0.22, 0.15], [0.22, 0.15, 0.5, 0.58], [0.5, 0.58, 0.78, 0.15], [0.78, 0.15, 0.84, 0.85]],
  N: [[0.22, 0.85, 0.22, 0.15], [0.22, 0.15, 0.78, 0.85], [0.78, 0.85, 0.78, 0.15]],
  O: [[0.25, 0.2, 0.75, 0.2], [0.75, 0.2, 0.78, 0.8], [0.78, 0.8, 0.22, 0.8], [0.22, 0.8, 0.25, 0.2]],
  P: [[0.24, 0.85, 0.24, 0.15], [0.24, 0.15, 0.74, 0.2], [0.74, 0.2, 0.74, 0.48], [0.74, 0.48, 0.24, 0.5]],
  Q: [[0.25, 0.2, 0.75, 0.2], [0.75, 0.2, 0.75, 0.78], [0.75, 0.78, 0.25, 0.78], [0.25, 0.78, 0.25, 0.2], [0.55, 0.6, 0.84, 0.88]],
  R: [[0.24, 0.85, 0.24, 0.15], [0.24, 0.15, 0.72, 0.22], [0.72, 0.22, 0.72, 0.48], [0.72, 0.48, 0.24, 0.5], [0.42, 0.5, 0.78, 0.85]],
  S: [[0.76, 0.2, 0.26, 0.2], [0.26, 0.2, 0.26, 0.48], [0.26, 0.48, 0.74, 0.52], [0.74, 0.52, 0.74, 0.82], [0.74, 0.82, 0.24, 0.82]],
  T: [[0.18, 0.18, 0.82, 0.18], [0.5, 0.18, 0.5, 0.85]],
  U: [[0.22, 0.15, 0.24, 0.78], [0.24, 0.78, 0.76, 0.78], [0.76, 0.78, 0.78, 0.15]],
  V: [[0.18, 0.15, 0.5, 0.85], [0.5, 0.85, 0.82, 0.15]],
  W: [[0.14, 0.15, 0.32, 0.85], [0.32, 0.85, 0.5, 0.42], [0.5, 0.42, 0.68, 0.85], [0.68, 0.85, 0.86, 0.15]],
  X: [[0.2, 0.15, 0.8, 0.85], [0.8, 0.15, 0.2, 0.85]],
  Y: [[0.2, 0.15, 0.5, 0.5], [0.8, 0.15, 0.5, 0.5], [0.5, 0.5, 0.5, 0.85]],
  Z: [[0.2, 0.18, 0.8, 0.18], [0.8, 0.18, 0.2, 0.82], [0.2, 0.82, 0.8, 0.82]],
};
function sampleSegments(
  segments: Array<[number, number, number, number]>,
  count: number,
  bounds = { minX: 25, maxX: 75, minY: 20, maxY: 80 }
): Array<{ x: number; y: number }> {
  if (count <= 0) return [];
  const lengths = segments.map(([x1, y1, x2, y2]) => Math.hypot(x2 - x1, y2 - y1));
  const totalLen = lengths.reduce((a, b) => a + b, 0) || 1;
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < count; i++) {
    const targetDist = count === 1 ? 0 : (i / (count - 1)) * totalLen * 0.999;
    let acc = 0;
    let chosen = segments[segments.length - 1];
    let localT = 1;
    for (let s = 0; s < segments.length; s++) {
      if (acc + lengths[s] >= targetDist) {
        chosen = segments[s];
        localT = lengths[s] > 0 ? (targetDist - acc) / lengths[s] : 0;
        break;
      }
      acc += lengths[s];
    }
    const nx = chosen[0] + (chosen[2] - chosen[0]) * localT;
    const ny = chosen[1] + (chosen[3] - chosen[1]) * localT;
    pts.push({
      x: Number((bounds.minX + nx * (bounds.maxX - bounds.minX)).toFixed(2)),
      y: Number((bounds.minY + ny * (bounds.maxY - bounds.minY)).toFixed(2)),
    });
  }
  return pts;
}
export function applyFormationToPositions(
  posiciones: PosicionIntegrante[],
  tipo: TipoFormacion,
  options?: { letra?: string; selectedIds?: string[] }
): PosicionIntegrante[] {
  const targetSet =
    options?.selectedIds && options.selectedIds.length > 0
      ? new Set(options.selectedIds)
      : new Set(posiciones.map((p) => p.integranteId));
  const targets = posiciones.filter((p) => targetSet.has(p.integranteId));
  const n = targets.length;
  if (n === 0) return posiciones;
  const newCoords: Array<{ x: number; y: number }> = [];
  switch (tipo) {
    case 'linea_horizontal': {
      // Si son más de 14 integrantes, organiza en 2 líneas de frente (Company Front doble)
      const rows = n > 14 ? 2 : 1;
      const perRow = Math.ceil(n / rows);
      for (let i = 0; i < n; i++) {
        const r = Math.floor(i / perRow);
        const c = i % perRow;
        const countInThisRow = r === rows - 1 ? n - r * perRow : perRow;
        const spanX = Math.min(72, Math.max(24, countInThisRow * 4.5));
        const startX = 50 - spanX / 2;
        const x = countInThisRow <= 1 ? 50 : startX + (c / (countInThisRow - 1)) * spanX;
        const y = rows === 1 ? 50 : 44 + r * 12;
        newCoords.push({ x, y });
      }
      break;
    }
    case 'linea_vertical': {
      const cols = n > 12 ? 2 : 1;
      const perCol = Math.ceil(n / cols);
      for (let i = 0; i < n; i++) {
        const col = Math.floor(i / perCol);
        const row = i % perCol;
        const countInCol = col === cols - 1 ? n - col * perCol : perCol;
        const spanY = Math.min(68, Math.max(24, countInCol * 5.2));
        const startY = 50 - spanY / 2;
        const x = cols === 1 ? 50 : 44 + col * 12;
        const y = countInCol <= 1 ? 50 : startY + (row / (countInCol - 1)) * spanY;
        newCoords.push({ x, y });
      }
      break;
    }
    case 'diagonal': {
      const lines = n > 14 ? 2 : 1;
      const perLine = Math.ceil(n / lines);
      for (let i = 0; i < n; i++) {
        const l = Math.floor(i / perLine);
        const idx = i % perLine;
        const countInLine = l === lines - 1 ? n - l * perLine : perLine;
        const t = countInLine <= 1 ? 0.5 : idx / (countInLine - 1);
        const offset = l * 8;
        newCoords.push({
          x: 20 + t * 56 + offset,
          y: 22 + t * 56 - offset * 0.5,
        });
      }
      break;
    }
    case 'circulo': {
      const rx = 24;
      const ry = 32;
      for (let i = 0; i < n; i++) {
        const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
        newCoords.push({
          x: 50 + Math.cos(angle) * rx,
          y: 50 + Math.sin(angle) * ry,
        });
      }
      break;
    }
    case 'semicirculo': {
      // Arco de concierto mirando hacia el frente (abajo, y=75)
      const rx = 30;
      const ry = 34;
      for (let i = 0; i < n; i++) {
        const t = n <= 1 ? 0.5 : i / (n - 1);
        const angle = Math.PI + t * Math.PI; // de 180° a 360° (arco superior abriéndose hacia abajo)
        newCoords.push({
          x: 50 + Math.cos(angle) * rx,
          y: 66 + Math.sin(angle) * ry,
        });
      }
      break;
    }
    case 'cuadrado': {
      // Perímetro cuadrado perfecto
      const segs: Array<[number, number, number, number]> = [
        [0, 0, 1, 0],
        [1, 0, 1, 1],
        [1, 1, 0, 1],
        [0, 1, 0, 0],
      ];
      newCoords.push(
        ...sampleSegments(segs, n, { minX: 30, maxX: 70, minY: 22, maxY: 78 })
      );
      break;
    }
    case 'rectangulo': {
      // Bloque de desfile (filas x columnas ordenadas por sección)
      const cols = Math.min(8, Math.max(4, Math.ceil(Math.sqrt(n * 1.5))));
      const rows = Math.ceil(n / cols);
      const spanX = Math.min(56, (cols - 1) * 7.5);
      const spanY = Math.min(52, (rows - 1) * 11);
      for (let i = 0; i < n; i++) {
        const r = Math.floor(i / cols);
        const c = i % cols;
        newCoords.push({
          x: cols <= 1 ? 50 : 50 - spanX / 2 + (c / (cols - 1)) * spanX,
          y: rows <= 1 ? 50 : 50 - spanY / 2 + (r / (rows - 1)) * spanY,
        });
      }
      break;
    }
    case 'flecha': {
      // Cuña en V / Flecha apuntando hacia el palco (abajo y=78)
      const segs: Array<[number, number, number, number]> = [
        [0.08, 0.25, 0.5, 0.85],
        [0.5, 0.85, 0.92, 0.25],
        [0.5, 0.15, 0.5, 0.78],
      ];
      newCoords.push(
        ...sampleSegments(segs, n, { minX: 22, maxX: 78, minY: 18, maxY: 82 })
      );
      break;
    }
    case 'rombo': {
      const segs: Array<[number, number, number, number]> = [
        [0.5, 0.05, 0.95, 0.5],
        [0.95, 0.5, 0.5, 0.95],
        [0.5, 0.95, 0.05, 0.5],
        [0.05, 0.5, 0.5, 0.05],
      ];
      newCoords.push(
        ...sampleSegments(segs, n, { minX: 26, maxX: 74, minY: 18, maxY: 82 })
      );
      break;
    }
    case 'estrella': {
      const ptsStar: Array<[number, number]> = [];
      for (let k = 0; k < 10; k++) {
        const r = k % 2 === 0 ? 0.48 : 0.21;
        const ang = (k / 10) * Math.PI * 2 - Math.PI / 2;
        ptsStar.push([0.5 + Math.cos(ang) * r, 0.5 + Math.sin(ang) * r]);
      }
      const segs: Array<[number, number, number, number]> = [];
      for (let k = 0; k < 10; k++) {
        const next = (k + 1) % 10;
        segs.push([ptsStar[k][0], ptsStar[k][1], ptsStar[next][0], ptsStar[next][1]]);
      }
      newCoords.push(
        ...sampleSegments(segs, n, { minX: 24, maxX: 76, minY: 16, maxY: 84 })
      );
      break;
    }
    case 'letra': {
      const rawText = (options?.letra || 'M').toUpperCase().replace(/[^A-Z]/g, '') || 'M';
      const chars = rawText.slice(0, 3).split('');
      const allSegs: Array<[number, number, number, number]> = [];
      chars.forEach((ch, idx) => {
        const baseSegs = LETTER_PATHS[ch] || LETTER_PATHS.M;
        const widthPerChar = 1 / chars.length;
        const offsetX = idx * widthPerChar;
        baseSegs.forEach(([x1, y1, x2, y2]) => {
          allSegs.push([
            offsetX + x1 * widthPerChar * 0.92,
            y1,
            offsetX + x2 * widthPerChar * 0.92,
            y2,
          ]);
        });
      });
      newCoords.push(
        ...sampleSegments(allSegs, n, {
          minX: chars.length > 1 ? 16 : 28,
          maxX: chars.length > 1 ? 84 : 72,
          minY: 18,
          maxY: 82,
        })
      );
      break;
    }
    case 'personalizada':
    default: {
      // Espiral sinfónica
      for (let i = 0; i < n; i++) {
        const t = i / Math.max(1, n - 1);
        const angle = t * Math.PI * 3.5;
        const radius = 6 + t * 24;
        newCoords.push({
          x: 50 + Math.cos(angle) * radius,
          y: 50 + Math.sin(angle) * (radius * 1.2),
        });
      }
      break;
    }
  }
  let targetIdx = 0;
  return posiciones.map((pos) => {
    if (!targetSet.has(pos.integranteId)) return pos;
    const coord = newCoords[targetIdx++];
    return {
      ...pos,
      x: Number(Math.max(4, Math.min(96, coord.x)).toFixed(2)),
      y: Number(Math.max(6, Math.min(94, coord.y)).toFixed(2)),
    };
  });
}
// Convert normalized field coordinates (0..100, 0..100) into official Marching Band coordinates
export function formatFieldCoordinate(x: number, y: number): {
  horizontalLabel: string;
  verticalLabel: string;
  shortCoord: string;
} {
  // x: 0..100 corresponds to 0..100 yards (50 is center 50-yard line)
  const yardFromCenter = x - 50;
  const side = Math.abs(yardFromCenter) < 0.25 ? 'Centro' : yardFromCenter < 0 ? 'Lado 1 (Izq)' : 'Lado 2 (Der)';
  const actualYardLine = 50 - Math.abs(Math.round(yardFromCenter / 5) * 5);
  const offsetYards = Math.abs(yardFromCenter) - Math.floor(Math.abs(yardFromCenter) / 5) * 5;
  const stepsFromYardLine = Number(((offsetYards / 5) * 8).toFixed(1));
  const horizontalLabel =
    side === 'Centro'
      ? 'Sobre la Yarda 50 Central'
      : stepsFromYardLine === 0
      ? `${side} • Sobre Yarda ${actualYardLine}`
      : `${side} • ${stepsFromYardLine} pasos dentro de Yarda ${actualYardLine}`;
  // y: 0 is Back Sideline (Fondo), 100 is Front Sideline (Palco).
  // Front Hash is ~y=65, Back Hash is ~y=35
  let verticalLabel = '';
  if (y >= 65) {
    const stepsFront = Number((((y - 65) / 35) * 28).toFixed(1));
    verticalLabel = `${stepsFront} pasos delante del Hash Delantero`;
  } else if (y >= 50) {
    const stepsBehindFront = Number((((65 - y) / 15) * 12).toFixed(1));
    verticalLabel = `${stepsBehindFront} pasos detrás del Hash Delantero`;
  } else if (y >= 35) {
    const stepsFrontBack = Number((((y - 35) / 15) * 12).toFixed(1));
    verticalLabel = `${stepsFrontBack} pasos delante del Hash Trasero`;
  } else {
    const stepsBehindBack = Number((((35 - y) / 35) * 28).toFixed(1));
    verticalLabel = `${stepsBehindBack} pasos detrás del Hash Trasero`;
  }
  return {
    horizontalLabel,
    verticalLabel,
    shortCoord: `Yarda ${actualYardLine} (${side === 'Centro' ? 'C' : yardFromCenter < 0 ? 'L1' : 'L2'}) • X:${x.toFixed(1)} Y:${y.toFixed(1)}`,
  };
}
export function calculateMovementMetrics(
  start: PosicionIntegrante,
  end: PosicionIntegrante,
  conteos: number,
  bpm: number
): {
  distanceYards: number;
  distanceMeters: number;
  steps8to5: number;
  durationSeconds: number;
  stepSizeRatio: string;
  directionDegrees: number;
  directionLabel: string;
  difficulty: 'optimo' | 'exigente' | 'extremo' | 'estatico';
} {
  // 100 units X = 100 yards; 100 units Y = 53.33 yards
  const dxYards = end.x - start.x;
  const dyYards = ((end.y - start.y) / 100) * 53.33;
  const distanceYards = Math.hypot(dxYards, dyYards);
  const distanceMeters = distanceYards * 0.9144;
  // 8 steps = 5 yards -> 1.6 steps per yard
  const steps8to5 = distanceYards * 1.6;
  const durationSeconds = (conteos / Math.max(40, bpm)) * 60;
  let stepSizeRatio = 'Mark Time (En su lugar)';
  let difficulty: 'optimo' | 'exigente' | 'extremo' | 'estatico' = 'estatico';
  if (distanceYards > 0.15) {
    // How many counts to cover 5 yards at this speed:
    const yardsPerCount = distanceYards / Math.max(1, conteos);
    const stepsPer5Yards = 5 / yardsPerCount;
    stepSizeRatio = `${stepsPer5Yards.toFixed(1)} a 5`;
    if (stepsPer5Yards >= 7.2) {
      difficulty = 'optimo';
    } else if (stepsPer5Yards >= 5.2) {
      difficulty = 'exigente';
    } else {
      difficulty = 'extremo';
    }
  }
  const rad = Math.atan2(dyYards, dxYards);
  const deg = (Math.round((rad * 180) / Math.PI) + 360) % 360;
  let directionLabel = 'En posición';
  if (distanceYards > 0.15) {
    if (deg >= 337.5 || deg < 22.5) directionLabel = 'Este (Hacia Lado 2)';
    else if (deg >= 22.5 && deg < 67.5) directionLabel = 'Sureste (Diagonal Frente-Der)';
    else if (deg >= 67.5 && deg < 112.5) directionLabel = 'Sur (Hacia Palco Principal)';
    else if (deg >= 112.5 && deg < 157.5) directionLabel = 'Suroeste (Diagonal Frente-Izq)';
    else if (deg >= 157.5 && deg < 202.5) directionLabel = 'Oeste (Hacia Lado 1)';
    else if (deg >= 202.5 && deg < 247.5) directionLabel = 'Noroeste (Diagonal Fondo-Izq)';
    else if (deg >= 247.5 && deg < 292.5) directionLabel = 'Norte (Hacia Fondo)';
    else directionLabel = 'Noreste (Diagonal Fondo-Der)';
  }
  return {
    distanceYards: Number(distanceYards.toFixed(2)),
    distanceMeters: Number(distanceMeters.toFixed(2)),
    steps8to5: Number(steps8to5.toFixed(1)),
    durationSeconds: Number(durationSeconds.toFixed(1)),
    stepSizeRatio,
    directionDegrees: deg,
    directionLabel,
    difficulty,
  };
}
// Interpolate between two positions with optional curved trajectory
export function interpolatePosition(
  start: PosicionIntegrante,
  end: PosicionIntegrante,
  t: number // 0..1
): { x: number; y: number } {
  const clamped = Math.max(0, Math.min(1, t));
  const traj = end.trayectoriaTipo || 'recta';
  const curvature = end.curvatura ?? (traj === 'curva_horario' ? 14 : traj === 'curva_antihorario' ? -14 : 0);
  if (traj === 'recta' || Math.abs(curvature) < 0.1) {
    return {
      x: start.x + (end.x - start.x) * clamped,
      y: start.y + (end.y - start.y) * clamped,
    };
  }
  // Quadratic Bézier curve with perpendicular control point
  const midX = (start.x + end.x) / 2;
  const midY = (start.y + end.y) / 2;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.hypot(dx, dy) || 1;
  const perpX = -dy / len;
  const perpY = dx / len;
  const ctrlX = midX + perpX * curvature;
  const ctrlY = midY + perpY * curvature;
  const u = 1 - clamped;
  return {
    x: u * u * start.x + 2 * u * clamped * ctrlX + clamped * clamped * end.x,
    y: u * u * start.y + 2 * u * clamped * ctrlY + clamped * clamped * end.y,
  };
}

// =============================================================================
// FORMACIONES A PARTIR DE UNA IMAGEN (escaneo de silueta) Y DE PUNTOS LIBRES
// =============================================================================

export interface PuntoNormalizado {
  x: number; // 0..100
  y: number; // 0..100
}

export interface ImageScanResult {
  points: PuntoNormalizado[];
  qualityOk: boolean;
  qualityWarning: string | null;
  detectedInvert: boolean;
  suggestedThreshold: number;
}

/** Calcula el umbral óptimo de Otsu (0..255) y rango dinámico de luminancia. */
function computeOtsuAndContrast(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  step: number
): { otsu: number; p5: number; p95: number; transparentRatio: number; borderLum: number } {
  const hist = new Array<number>(256).fill(0);
  let total = 0;
  let transparentCount = 0;
  let borderSum = 0;
  let borderCount = 0;

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (y * width + x) * 4;
      const alpha = data[i + 3];
      if (alpha < 128) {
        transparentCount++;
        continue;
      }
      const lum = Math.max(
        0,
        Math.min(255, Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]))
      );
      hist[lum]++;
      total++;
      if (x <= step * 2 || y <= step * 2 || x >= width - step * 2 - 1 || y >= height - step * 2 - 1) {
        borderSum += lum;
        borderCount++;
      }
    }
  }

  const samples = total + transparentCount;
  const transparentRatio = samples > 0 ? transparentCount / samples : 0;
  const borderLum = borderCount > 0 ? borderSum / borderCount : 240;

  if (total === 0) {
    return { otsu: 128, p5: 0, p95: 0, transparentRatio, borderLum };
  }

  let acc = 0;
  let p5 = 0;
  let p95 = 255;
  let gotP5 = false;
  let sumAll = 0;
  for (let b = 0; b < 256; b++) {
    acc += hist[b];
    sumAll += b * hist[b];
    if (!gotP5 && acc >= total * 0.05) {
      p5 = b;
      gotP5 = true;
    }
    if (acc >= total * 0.95) {
      p95 = b;
      break;
    }
  }
  for (let b = p95 + 1; b < 256; b++) sumAll += b * hist[b];

  let sumB = 0;
  let wB = 0;
  let maxVar = -1;
  let otsu = 128;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (wB === 0) continue;
    const wF = total - wB;
    if (wF === 0) break;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sumAll - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > maxVar) {
      maxVar = between;
      otsu = t;
    }
  }

  return { otsu, p5, p95, transparentRatio, borderLum };
}

/**
 * Analiza una imagen PNG/JPG, aísla la figura principal del fondo, elimina ruido
 * aislado, extrae contornos reales preservando proporciones y distribuye N puntos.
 */
export function analyzeAndExtractImageFormation(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  count: number,
  opts: { threshold?: number; invert?: boolean; margin?: number; autoDetect?: boolean } = {}
): ImageScanResult {
  const margin = opts.margin ?? 8;
  if (width < 4 || height < 4 || count <= 0) {
    return {
      points: [],
      qualityOk: false,
      qualityWarning: 'La imagen es demasiado pequeña o no hay integrantes para ubicar.',
      detectedInvert: false,
      suggestedThreshold: 128,
    };
  }

  const maxGrid = 220;
  const step = Math.max(1, Math.floor(Math.max(width, height) / maxGrid));
  const stats = computeOtsuAndContrast(data, width, height, step);
  const useAlpha = stats.transparentRatio >= 0.08 && stats.transparentRatio <= 0.97;
  const detectedInvert = stats.borderLum < 128;
  const invert = opts.autoDetect ? detectedInvert : (opts.invert ?? detectedInvert);
  const threshold = opts.autoDetect ? stats.otsu : (opts.threshold ?? stats.otsu);

  const gw = Math.ceil(width / step);
  const gh = Math.ceil(height / step);
  const rawMask = new Uint8Array(gw * gh);

  for (let gy = 0; gy < gh; gy++) {
    const y = Math.min(height - 1, gy * step);
    for (let gx = 0; gx < gw; gx++) {
      const x = Math.min(width - 1, gx * step);
      const i = (y * width + x) * 4;
      const alpha = data[i + 3];
      if (useAlpha) {
        if (alpha >= 128) rawMask[gy * gw + gx] = 1;
      } else {
        if (alpha < 40) continue;
        const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        if (invert ? lum > threshold : lum < threshold) {
          rawMask[gy * gw + gx] = 1;
        }
      }
    }
  }

  // Filtrado de ruido (morfología 3x3: descarta píxeles aislados o artefactos JPG)
  const cleanMask = new Uint8Array(gw * gh);
  let cleanCount = 0;
  for (let gy = 0; gy < gh; gy++) {
    for (let gx = 0; gx < gw; gx++) {
      const idx = gy * gw + gx;
      if (!rawMask[idx]) continue;
      // Ignorar borde exterior de 1px si hay marco de recorte
      if (gx === 0 || gy === 0 || gx === gw - 1 || gy === gh - 1) continue;
      let neighbors = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          if (rawMask[(gy + dy) * gw + (gx + dx)]) neighbors++;
        }
      }
      if (neighbors >= 2) {
        cleanMask[idx] = 1;
        cleanCount++;
      }
    }
  }

  // Si un trazo muy fino perdió puntos por filtro estricto, usar rawMask interior
  const activeMask = cleanCount >= Math.max(8, count) ? cleanMask : rawMask;

  const contourPts: Array<{ x: number; y: number }> = [];
  const allPts: Array<{ x: number; y: number }> = [];
  for (let gy = 1; gy < gh - 1; gy++) {
    for (let gx = 1; gx < gw - 1; gx++) {
      const idx = gy * gw + gx;
      if (!activeMask[idx]) continue;
      const pt = { x: gx * step, y: gy * step };
      allPts.push(pt);
      const isEdge =
        !activeMask[(gy - 1) * gw + gx] ||
        !activeMask[(gy + 1) * gw + gx] ||
        !activeMask[gy * gw + (gx - 1)] ||
        !activeMask[gy * gw + (gx + 1)];
      if (isEdge) contourPts.push(pt);
    }
  }

  const contrastRange = stats.p95 - stats.p5;
  const fillRatio = allPts.length / Math.max(1, gw * gh);

  if (!useAlpha && contrastRange < 26) {
    return {
      points: [],
      qualityOk: false,
      qualityWarning:
        'La imagen tiene muy poco contraste entre la figura y el fondo. Usa una silueta nítida (negro sobre blanco o PNG transparente) para obtener mejores resultados.',
      detectedInvert,
      suggestedThreshold: stats.otsu,
    };
  }

  if (allPts.length < Math.max(4, Math.floor(count * 0.4))) {
    return {
      points: [],
      qualityOk: false,
      qualityWarning:
        'No se detectó una figura definida. Prueba invertir la detección (fondo claro/oscuro) o ajustar el umbral manualmente.',
      detectedInvert,
      suggestedThreshold: stats.otsu,
    };
  }

  if (fillRatio > 0.88) {
    return {
      points: [],
      qualityOk: false,
      qualityWarning:
        'El área detectada cubre casi todo el lienzo. Invierte el modo claro/oscuro o ajusta el umbral para aislar solo la figura.',
      detectedInvert,
      suggestedThreshold: stats.otsu,
    };
  }

  // Priorizar contornos cuando hay suficientes puntos de borde (siluetas y logos)
  const candidates =
    contourPts.length >= Math.max(12, Math.round(count * 1.35)) ? contourPts : allPts;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const c of candidates) {
    if (c.x < minX) minX = c.x;
    if (c.x > maxX) maxX = c.x;
    if (c.y < minY) minY = c.y;
    if (c.y > maxY) maxY = c.y;
  }

  // Preservar proporción original (fit-inside centrado en 50,50)
  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const maxSpan = Math.max(spanX, spanY);
  const usable = 100 - margin * 2;
  const offsetX = margin + (usable - (spanX / maxSpan) * usable) / 2;
  const offsetY = margin + (usable - (spanY / maxSpan) * usable) / 2;

  const norm = candidates.map((c) => ({
    x: offsetX + ((c.x - minX) / maxSpan) * usable,
    y: offsetY + ((c.y - minY) / maxSpan) * usable,
  }));

  // Farthest point sampling: distribución uniforme sobre el contorno/figura
  const chosen: PuntoNormalizado[] = [];
  let seedIdx = 0;
  let bestDistToCenter = Infinity;
  for (let i = 0; i < norm.length; i++) {
    const d = Math.hypot(norm[i].x - 50, norm[i].y - 50);
    if (d < bestDistToCenter) {
      bestDistToCenter = d;
      seedIdx = i;
    }
  }
  chosen.push(norm[seedIdx]);
  const dist = new Array<number>(norm.length).fill(Infinity);

  while (chosen.length < Math.min(count, norm.length)) {
    const last = chosen[chosen.length - 1];
    let farIdx = 0;
    let farDist = -1;
    for (let i = 0; i < norm.length; i++) {
      const d = Math.hypot(norm[i].x - last.x, norm[i].y - last.y);
      if (d < dist[i]) dist[i] = d;
      if (dist[i] > farDist) {
        farDist = dist[i];
        farIdx = i;
      }
    }
    chosen.push(norm[farIdx]);
  }

  const points = chosen
    .map((p) => ({ x: Number(p.x.toFixed(2)), y: Number(p.y.toFixed(2)) }))
    .sort((a, b) => (Math.abs(a.y - b.y) > 5 ? a.y - b.y : a.x - b.x));

  return {
    points,
    qualityOk: true,
    qualityWarning: null,
    detectedInvert,
    suggestedThreshold: stats.otsu,
  };
}

/** Wrapper compatible para extracción directa de puntos desde ImageData. */
export function extractFormationFromImageData(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  count: number,
  opts: { threshold?: number; invert?: boolean; margin?: number } = {}
): PuntoNormalizado[] {
  return analyzeAndExtractImageFormation(data, width, height, count, opts).points;
}

/** Remuestrea un trazo secuencial por longitud de arco sin desordenar su recorrido. */
function resampleSingleStroke(
  rawStroke: PuntoNormalizado[],
  count: number,
  closed = false
): PuntoNormalizado[] {
  if (rawStroke.length === 0 || count <= 0) return [];
  if (rawStroke.length === 1 || count === 1) {
    return Array.from({ length: count }, () => ({ ...rawStroke[0] }));
  }
  const path =
    closed && rawStroke.length >= 3 ? [...rawStroke, rawStroke[0]] : [...rawStroke];
  const segLen = path.map((p, i) =>
    i === 0 ? 0 : Math.hypot(p.x - path[i - 1].x, p.y - path[i - 1].y)
  );
  const total = segLen.reduce((a, b) => a + b, 0);
  if (total < 0.001) {
    return Array.from({ length: count }, () => ({ ...rawStroke[0] }));
  }

  const out: PuntoNormalizado[] = [];
  const divisor = closed ? count : Math.max(1, count - 1);
  for (let i = 0; i < count; i++) {
    const target = (i / divisor) * total;
    let acc = 0;
    let placed = path[path.length - 1];
    for (let s = 1; s < path.length; s++) {
      if (acc + segLen[s] >= target - 0.001) {
        const t = segLen[s] > 0 ? (target - acc) / segLen[s] : 0;
        placed = {
          x: path[s - 1].x + (path[s].x - path[s - 1].x) * t,
          y: path[s - 1].y + (path[s].y - path[s - 1].y) * t,
        };
        break;
      }
      acc += segLen[s];
    }
    out.push({ x: Number(placed.x.toFixed(2)), y: Number(placed.y.toFixed(2)) });
  }
  return out;
}

/**
 * Distribuye N integrantes proporcionalmente sobre uno o varios trazos dibujados
 * a mano (lápiz continuo), manteniendo proporciones y evitando amontonamientos.
 */
export function distributeAlongStrokes(
  strokes: PuntoNormalizado[][],
  count: number,
  opts: { closeLast?: boolean } = {}
): PuntoNormalizado[] {
  const valid = strokes.filter((s) => s.length >= 1);
  if (valid.length === 0 || count <= 0) return [];
  if (valid.length === 1) {
    return resampleSingleStroke(valid[0], count, Boolean(opts.closeLast));
  }

  const lengths = valid.map((s, idx) => {
    const isClosed = Boolean(opts.closeLast) && idx === valid.length - 1 && s.length >= 3;
    const pts = isClosed ? [...s, s[0]] : s;
    let len = 0;
    for (let i = 1; i < pts.length; i++) {
      len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    }
    return Math.max(1, len);
  });
  const totalLen = lengths.reduce((a, b) => a + b, 0);

  const allocs = lengths.map((len) => Math.max(1, Math.floor((len / totalLen) * count)));
  let assigned = allocs.reduce((a, b) => a + b, 0);
  while (assigned > count) {
    const maxIdx = allocs.indexOf(Math.max(...allocs));
    if (allocs[maxIdx] > 1) {
      allocs[maxIdx]--;
      assigned--;
    } else break;
  }
  let idxCursor = 0;
  while (assigned < count) {
    allocs[idxCursor % allocs.length]++;
    assigned++;
    idxCursor++;
  }

  const out: PuntoNormalizado[] = [];
  valid.forEach((stroke, idx) => {
    const isClosed = Boolean(opts.closeLast) && idx === valid.length - 1 && stroke.length >= 3;
    out.push(...resampleSingleStroke(stroke, allocs[idx], isClosed));
  });
  return out.slice(0, count);
}

/**
 * Distribuye N integrantes a lo largo de una secuencia de puntos dibujada a mano.
 */
export function distributeAlongCustomPoints(
  points: PuntoNormalizado[],
  count: number
): PuntoNormalizado[] {
  return resampleSingleStroke(points, count, false);
}

/** Aplica una lista de puntos normalizados a las posiciones actuales. */
export function applyPointsToPositions(
  positions: PosicionIntegrante[],
  points: PuntoNormalizado[],
  selectedIds?: string[]
): PosicionIntegrante[] {
  if (points.length === 0) return positions;
  const targets = positions.filter(
    (p) => !selectedIds || selectedIds.length === 0 || selectedIds.includes(p.integranteId)
  );
  return positions.map((p) => {
    const idx = targets.findIndex((t) => t.integranteId === p.integranteId);
    if (idx === -1) return p;
    const pt = points[idx % points.length];
    return {
      ...p,
      x: Number(Math.max(3, Math.min(97, pt.x)).toFixed(2)),
      y: Number(Math.max(4, Math.min(96, pt.y)).toFixed(2)),
    };
  });
}
