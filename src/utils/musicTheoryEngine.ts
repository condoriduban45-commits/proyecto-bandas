// =============================================================================
// MARCHCORE / MARCHCORE — MOTOR DE TEORÍA MUSICAL, TRANSPOSICIÓN,
// EXPORTACIÓN MIDI BINARIA (SMF) E IMPORTACIÓN/EXPORTACIÓN MUSICXML
// =============================================================================
export type ClaveMusical = 'sol' | 'fa' | 'do' | 'percusion';
export type FiguraDuracion =
  | 'redonda'
  | 'blanca'
  | 'negra'
  | 'corchea'
  | 'semicorchea'
  | 'fusa'
  | 'semifusa';
export type AlteracionNota = 'ninguna' | 'sostenido' | 'bemol' | 'becuadro';
export type DinamicaMusical = 'pp' | 'p' | 'mp' | 'mf' | 'f' | 'ff' | 'fff' | 'sfz';
export type ArticulacionMusical =
  | 'ninguna'
  | 'staccato'
  | 'acento'
  | 'marcato'
  | 'tenuto'
  | 'calderon';
export type BarraCompasTipo =
  | 'simple'
  | 'doble'
  | 'final'
  | 'repeticion_inicio'
  | 'repeticion_fin';
export type NavegacionMarcador =
  | 'ninguno'
  | 'casilla_1'
  | 'casilla_2'
  | 'dc_al_fine'
  | 'ds_al_coda'
  | 'coda'
  | 'segno'
  | 'fine';
/**
 * Motores de síntesis disponibles en scoreAudioPlayer.
 * Cada timbre define una técnica de generación distinta (metales con formantes y
 * "blat" de ataque, maderas con ruido de aire, percusión con transitorios, etc.).
 */
export type TimbreInstrumento =
  | 'brass_high'
  | 'brass_low'
  | 'woodwind_reed'
  | 'woodwind_flute'
  | 'mallet'
  | 'snare'
  | 'bass_drum'
  | 'cymbals'
  | 'piano'
  | 'plucked'
  | 'panpipe'
  | 'strings'
  | 'organ'
  | 'timpani'
  | 'triangle'
  | 'tenor_drum';
export type FamiliaInstrumento =
  | 'Viento Metal'
  | 'Viento Madera'
  | 'Percusión'
  | 'Cuerdas'
  | 'Teclados'
  | 'Instrumentos Andinos'
  | 'Personalizado';
export interface InstrumentoCatalogo {
  id: string;
  codigo: string;
  nombre: string;
  familia: FamiliaInstrumento;
  claveDefecto: ClaveMusical;
  /**
   * Semitones to ADD to Concert Pitch to obtain Written Pitch for this instrument.
   * Example: Bb Trumpet sounds 2 semitones lower than written, so Written = Concert + 2.
   * Eb Alto Sax sounds 9 semitones lower (or +3/-9), so Written = Concert + 9.
   */
  semitonosTransposicion: number;
  tonalidadLabel: string;
  registroMinMidi: number;
  registroMaxMidi: number;
  registroTexto: string;
  timbre: TimbreInstrumento;
  midiProgram: number; // General MIDI program 0..127
  esPercusion: boolean;
}
export interface NotaEventoPartitura {
  id: string;
  pulsoInicio: number; // En negras desde el inicio del compás (ej. 0, 1, 1.5, 2...)
  duracion: FiguraDuracion;
  esSilencio: boolean;
  /**
   * MIDI pitch in CONCERT PITCH (e.g., 60 = C4, 62 = D4, 70 = Bb4).
   * For unpitched percussion: 60 = center hit, 64 = rim/accent, 57 = bass hit.
   */
  midiConcierto: number;
  alteracionExplicita?: AlteracionNota;
  puntillo?: boolean;
  ligadura?: boolean;
  tresillo?: boolean;
  dinamica?: DinamicaMusical;
  articulacion?: ArticulacionMusical;
  expresion?: string;
}
export interface CompasMetadata {
  numero: number; // 1-indexed
  indicacionCompas?: string; // e.g. '4/4', '3/4', '2/4', '6/8'
  armaduraConcierto?: number; // Quintas: -4 (Ab), -3 (Eb), -2 (Bb), -1 (F), 0 (C), +1 (G), +2 (D), +3 (A)
  barraInicio?: BarraCompasTipo;
  barraFin?: BarraCompasTipo;
  navegacion?: NavegacionMarcador;
  tempoCambio?: number;
  textoExpresion?: string;
}
export interface PentagramaInstrumento {
  id: string;
  instrumentoId: string;
  nombreMostrar: string;
  abreviatura: string;
  clave: ClaveMusical;
  semitonosTransposicion: number;
  esPercusion: boolean;
  timbre: InstrumentoCatalogo['timbre'];
  midiProgram: number;
  volumen: number; // 0..100
  mute: boolean;
  solo: boolean;
  /** Map of measureNumber (1..N) -> array of notes/rests */
  notasPorCompas: Record<number, NotaEventoPartitura[]>;
}
export interface ComposicionMusical {
  id: string;
  bandaId: string;
  titulo: string;
  subtitulo: string;
  compositor: string;
  arreglista: string;
  descripcion: string;
  observaciones: string;
  genero: 'Marcha Militar / Cívica' | 'Fanfarria de Apertura' | 'Show Corps-Style' | 'Obra Sinfónica' | 'Cadencia de Percusión' | 'Himno Institucional';
  dificultad: 'Grado 1 (Inicial)' | 'Grado 2 (Estudiantil)' | 'Grado 3 (Intermedio)' | 'Grado 4 (Avanzado)' | 'Grado 5 (Campeonato)';
  carpeta: string;
  fechaCreacion: string;
  actualizadoEn: string;
  autor: string;
  tonalidadConcierto: number; // Quintas: -2 = Si♭ Mayor, -3 = Mi♭ Mayor, -1 = Fa Mayor, 0 = Do Mayor, 1 = Sol Mayor
  indicacionCompas: string; // '4/4', '2/4', '3/4', '6/8'
  bpm: number;
  /**
   * Anacrusa (compás de "pickup"): pulsos que ocupa el PRIMER compás cuando la obra
   * arranca a contratiempo. 0 = compás completo (sin anacrusa).
   */
  anacrusaPulsos?: number;
  compases: CompasMetadata[];
  pentagramas: PentagramaInstrumento[];
}
export const CATALOGO_INSTRUMENTOS_BANDA: InstrumentoCatalogo[] = [
  {
    id: 'cat-trompeta-bb',
    codigo: 'TRP-BB',
    nombre: 'Trompeta en Si bemol (B♭)',
    familia: 'Viento Metal',
    claveDefecto: 'sol',
    semitonosTransposicion: 2,
    tonalidadLabel: 'Si♭ (+2 semitonos)',
    registroMinMidi: 54, // F#3
    registroMaxMidi: 84, // C6
    registroTexto: 'Fa#3 – Do6',
    timbre: 'brass_high',
    midiProgram: 56,
    esPercusion: false,
  },
  {
    id: 'cat-trompeta-c',
    codigo: 'TRP-C',
    nombre: 'Trompeta en Do (C)',
    familia: 'Viento Metal',
    claveDefecto: 'sol',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Do (Concierto)',
    registroMinMidi: 55,
    registroMaxMidi: 84,
    registroTexto: 'Sol3 – Do6',
    timbre: 'brass_high',
    midiProgram: 56,
    esPercusion: false,
  },
  {
    id: 'cat-sax-soprano',
    codigo: 'SXS-BB',
    nombre: 'Saxofón Soprano en Si bemol (B♭)',
    familia: 'Viento Madera',
    claveDefecto: 'sol',
    semitonosTransposicion: 2,
    tonalidadLabel: 'Si♭ (+2 semitonos)',
    registroMinMidi: 56,
    registroMaxMidi: 87,
    registroTexto: 'La♭3 – Mi♭6',
    timbre: 'woodwind_reed',
    midiProgram: 64,
    esPercusion: false,
  },
  {
    id: 'cat-sax-alto',
    codigo: 'SXA-EB',
    nombre: 'Saxofón Alto en Mi bemol (E♭)',
    familia: 'Viento Madera',
    claveDefecto: 'sol',
    semitonosTransposicion: 9,
    tonalidadLabel: 'Mi♭ (+9 semitonos / 6ta Mayor)',
    registroMinMidi: 49,
    registroMaxMidi: 80,
    registroTexto: 'Re♭3 – La♭5',
    timbre: 'woodwind_reed',
    midiProgram: 65,
    esPercusion: false,
  },
  {
    id: 'cat-sax-tenor',
    codigo: 'SXT-BB',
    nombre: 'Saxofón Tenor en Si bemol (B♭)',
    familia: 'Viento Madera',
    claveDefecto: 'sol',
    semitonosTransposicion: 14,
    tonalidadLabel: 'Si♭ (+14 semitonos / 9na Mayor)',
    registroMinMidi: 44,
    registroMaxMidi: 75,
    registroTexto: 'La♭2 – Mi♭5',
    timbre: 'woodwind_reed',
    midiProgram: 66,
    esPercusion: false,
  },
  {
    id: 'cat-sax-baritono',
    codigo: 'SXB-EB',
    nombre: 'Saxofón Barítono en Mi bemol (E♭)',
    familia: 'Viento Madera',
    claveDefecto: 'sol',
    semitonosTransposicion: 21,
    tonalidadLabel: 'Mi♭ (+21 semitonos)',
    registroMinMidi: 36,
    registroMaxMidi: 69,
    registroTexto: 'Do2 – La4',
    timbre: 'woodwind_reed',
    midiProgram: 67,
    esPercusion: false,
  },
  {
    id: 'cat-trombon',
    codigo: 'TRB-C',
    nombre: 'Trombón Tenor (Do)',
    familia: 'Viento Metal',
    claveDefecto: 'fa',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Do (Clave de Fa)',
    registroMinMidi: 40,
    registroMaxMidi: 70,
    registroTexto: 'Mi2 – Si♭4',
    timbre: 'brass_low',
    midiProgram: 57,
    esPercusion: false,
  },
  {
    id: 'cat-bombardino',
    codigo: 'EUP-C',
    nombre: 'Bombardino / Barítono',
    familia: 'Viento Metal',
    claveDefecto: 'fa',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Do (Clave de Fa) / Si♭ opcional',
    registroMinMidi: 38,
    registroMaxMidi: 70,
    registroTexto: 'Re2 – Si♭4',
    timbre: 'brass_low',
    midiProgram: 57,
    esPercusion: false,
  },
  {
    id: 'cat-tuba',
    codigo: 'TUB-C',
    nombre: 'Tuba / Sousafón',
    familia: 'Viento Metal',
    claveDefecto: 'fa',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Do (Clave de Fa)',
    registroMinMidi: 28,
    registroMaxMidi: 58,
    registroTexto: 'Mi1 – Si♭3',
    timbre: 'brass_low',
    midiProgram: 58,
    esPercusion: false,
  },
  {
    id: 'cat-clarinete-bb',
    codigo: 'CLR-BB',
    nombre: 'Clarinete en Si bemol (B♭)',
    familia: 'Viento Madera',
    claveDefecto: 'sol',
    semitonosTransposicion: 2,
    tonalidadLabel: 'Si♭ (+2 semitonos)',
    registroMinMidi: 50,
    registroMaxMidi: 88,
    registroTexto: 'Re3 – Mi6',
    timbre: 'woodwind_reed',
    midiProgram: 71,
    esPercusion: false,
  },
  {
    id: 'cat-flauta',
    codigo: 'FLT-C',
    nombre: 'Flauta Traversa (Do)',
    familia: 'Viento Madera',
    claveDefecto: 'sol',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Do (Concierto)',
    registroMinMidi: 60,
    registroMaxMidi: 96,
    registroTexto: 'Do4 – Do7',
    timbre: 'woodwind_flute',
    midiProgram: 73,
    esPercusion: false,
  },
  {
    id: 'cat-melofono-f',
    codigo: 'MEL-F',
    nombre: 'Melófono / Corno en Fa (F)',
    familia: 'Viento Metal',
    claveDefecto: 'sol',
    semitonosTransposicion: 7,
    tonalidadLabel: 'Fa (+7 semitonos / 5ta Justa)',
    registroMinMidi: 48,
    registroMaxMidi: 77,
    registroTexto: 'Do3 – Fa5',
    timbre: 'brass_low',
    midiProgram: 60,
    esPercusion: false,
  },
  {
    id: 'cat-percusion-lira',
    codigo: 'LIR-C',
    nombre: 'Percusión Melódica (Lira / Marimba)',
    familia: 'Percusión',
    claveDefecto: 'sol',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Do (Concierto)',
    registroMinMidi: 60,
    registroMaxMidi: 96,
    registroTexto: 'Do4 – Do7',
    timbre: 'mallet',
    midiProgram: 12,
    esPercusion: false,
  },
  {
    id: 'cat-redoblante',
    codigo: 'SNR',
    nombre: 'Redoblante de Marcha (Snare)',
    familia: 'Percusión',
    claveDefecto: 'percusion',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Percusión Indeterminada',
    registroMinMidi: 38,
    registroMaxMidi: 80,
    registroTexto: 'Parche / Aro (Rimshot)',
    timbre: 'snare',
    midiProgram: 118,
    esPercusion: true,
  },
  {
    id: 'cat-bombo',
    codigo: 'MBD',
    nombre: 'Bombo de Marcha (Bass Drum)',
    familia: 'Percusión',
    claveDefecto: 'percusion',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Percusión Tonal / Unísono',
    registroMinMidi: 35,
    registroMaxMidi: 75,
    registroTexto: 'Bombos 1 al 5',
    timbre: 'bass_drum',
    midiProgram: 116,
    esPercusion: true,
  },
  {
    id: 'cat-platillos',
    codigo: 'CYM',
    nombre: 'Platillos de Marcha (Cymbals)',
    familia: 'Percusión',
    claveDefecto: 'percusion',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Percusión (Crash / Hi-Hat)',
    registroMinMidi: 49,
    registroMaxMidi: 80,
    registroTexto: 'Crash / Sizzle / Choke',
    timbre: 'cymbals',
    midiProgram: 119,
    esPercusion: true,
  },
  // ===========================================================================
  // AMPLIACIÓN DE INSTRUMENTACIÓN (teclados, cuerdas, andinos y percusión sinfónica)
  // ===========================================================================
  {
    id: 'cat-piano',
    codigo: 'PNO',
    nombre: 'Piano de Concierto (Gran Cola)',
    familia: 'Teclados',
    claveDefecto: 'sol',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Do (No transpositor)',
    registroMinMidi: 21,
    registroMaxMidi: 108,
    registroTexto: 'La0 – Do8 (88 teclas)',
    timbre: 'piano',
    midiProgram: 0,
    esPercusion: false,
  },
  {
    id: 'cat-teclado-sint',
    codigo: 'KEY',
    nombre: 'Teclado / Sintetizador',
    familia: 'Teclados',
    claveDefecto: 'sol',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Do (No transpositor)',
    registroMinMidi: 36,
    registroMaxMidi: 96,
    registroTexto: 'Do2 – Do7',
    timbre: 'organ',
    midiProgram: 19,
    esPercusion: false,
  },
  {
    id: 'cat-zampona',
    codigo: 'ZAM',
    nombre: 'Zampoña / Siku (Andino)',
    familia: 'Instrumentos Andinos',
    claveDefecto: 'sol',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Do (No transpositor)',
    registroMinMidi: 55,
    registroMaxMidi: 88,
    registroTexto: 'Sol3 – Mi6 (toyo, zanka, malta)',
    timbre: 'panpipe',
    midiProgram: 75,
    esPercusion: false,
  },
  {
    id: 'cat-quena',
    codigo: 'QNA',
    nombre: 'Quena (Flauta Andina)',
    familia: 'Instrumentos Andinos',
    claveDefecto: 'sol',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Do (No transpositor)',
    registroMinMidi: 57,
    registroMaxMidi: 86,
    registroTexto: 'La3 – Re6',
    timbre: 'woodwind_flute',
    midiProgram: 72,
    esPercusion: false,
  },
  {
    id: 'cat-tarka',
    codigo: 'TRK',
    nombre: 'Tarka / Pinquillo (Andino)',
    familia: 'Instrumentos Andinos',
    claveDefecto: 'sol',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Do (No transpositor)',
    registroMinMidi: 60,
    registroMaxMidi: 91,
    registroTexto: 'Do4 – Sol6',
    timbre: 'woodwind_reed',
    midiProgram: 72,
    esPercusion: false,
  },
  {
    id: 'cat-charango',
    codigo: 'CHR',
    nombre: 'Charango (10 cuerdas)',
    familia: 'Cuerdas',
    claveDefecto: 'sol',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Do (No transpositor)',
    registroMinMidi: 55,
    registroMaxMidi: 84,
    registroTexto: 'Sol3 – Do6',
    timbre: 'plucked',
    midiProgram: 105,
    esPercusion: false,
  },
  {
    id: 'cat-guitarra',
    codigo: 'GTR',
    nombre: 'Guitarra Acústica',
    familia: 'Cuerdas',
    claveDefecto: 'sol',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Do (No transpositor)',
    registroMinMidi: 40,
    registroMaxMidi: 88,
    registroTexto: 'Mi2 – Mi6',
    timbre: 'plucked',
    midiProgram: 24,
    esPercusion: false,
  },
  {
    id: 'cat-bajo-electrico',
    codigo: 'EBS',
    nombre: 'Bajo Eléctrico',
    familia: 'Cuerdas',
    claveDefecto: 'fa',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Do (No transpositor, 8vb)',
    registroMinMidi: 28,
    registroMaxMidi: 67,
    registroTexto: 'Mi1 – Sol4',
    timbre: 'plucked',
    midiProgram: 33,
    esPercusion: false,
  },
  {
    id: 'cat-violin',
    codigo: 'VLN',
    nombre: 'Violín',
    familia: 'Cuerdas',
    claveDefecto: 'sol',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Do (No transpositor)',
    registroMinMidi: 55,
    registroMaxMidi: 103,
    registroTexto: 'Sol3 – Sol7',
    timbre: 'strings',
    midiProgram: 40,
    esPercusion: false,
  },
  {
    id: 'cat-viola',
    codigo: 'VLA',
    nombre: 'Viola',
    familia: 'Cuerdas',
    claveDefecto: 'do',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Do (No transpositor)',
    registroMinMidi: 48,
    registroMaxMidi: 91,
    registroTexto: 'Do3 – Sol6',
    timbre: 'strings',
    midiProgram: 41,
    esPercusion: false,
  },
  {
    id: 'cat-cello',
    codigo: 'VCL',
    nombre: 'Violonchelo',
    familia: 'Cuerdas',
    claveDefecto: 'fa',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Do (No transpositor)',
    registroMinMidi: 36,
    registroMaxMidi: 76,
    registroTexto: 'Do2 – Mi5',
    timbre: 'strings',
    midiProgram: 42,
    esPercusion: false,
  },
  {
    id: 'cat-contrabajo',
    codigo: 'CBS',
    nombre: 'Contrabajo',
    familia: 'Cuerdas',
    claveDefecto: 'fa',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Do (Suena 8vb)',
    registroMinMidi: 28,
    registroMaxMidi: 67,
    registroTexto: 'Mi1 – Sol4',
    timbre: 'strings',
    midiProgram: 43,
    esPercusion: false,
  },
  {
    id: 'cat-oboe',
    codigo: 'OBO',
    nombre: 'Oboe',
    familia: 'Viento Madera',
    claveDefecto: 'sol',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Do (No transpositor)',
    registroMinMidi: 58,
    registroMaxMidi: 91,
    registroTexto: 'Si♭3 – Sol6',
    timbre: 'woodwind_reed',
    midiProgram: 68,
    esPercusion: false,
  },
  {
    id: 'cat-fagot',
    codigo: 'FAG',
    nombre: 'Fagot',
    familia: 'Viento Madera',
    claveDefecto: 'fa',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Do (No transpositor)',
    registroMinMidi: 34,
    registroMaxMidi: 75,
    registroTexto: 'Si♭1 – Mi♭5',
    timbre: 'woodwind_reed',
    midiProgram: 70,
    esPercusion: false,
  },
  {
    id: 'cat-clarinete-bajo',
    codigo: 'CLB',
    nombre: 'Clarinete Bajo en Si bemol (B♭)',
    familia: 'Viento Madera',
    claveDefecto: 'sol',
    semitonosTransposicion: 2,
    tonalidadLabel: 'Si♭ (+2 semitonos, suena 8vb)',
    registroMinMidi: 34,
    registroMaxMidi: 84,
    registroTexto: 'Si♭1 – Do6',
    timbre: 'woodwind_reed',
    midiProgram: 71,
    esPercusion: false,
  },
  {
    id: 'cat-flautin',
    codigo: 'PIC',
    nombre: 'Flautín / Piccolo (Do)',
    familia: 'Viento Madera',
    claveDefecto: 'sol',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Do (Suena 8va)',
    registroMinMidi: 74,
    registroMaxMidi: 108,
    registroTexto: 'Re5 – Do8',
    timbre: 'woodwind_flute',
    midiProgram: 72,
    esPercusion: false,
  },
  {
    id: 'cat-corno-f',
    codigo: 'CRN',
    nombre: 'Corno Francés en Fa (F)',
    familia: 'Viento Metal',
    claveDefecto: 'sol',
    semitonosTransposicion: 7,
    tonalidadLabel: 'Fa (+7 semitonos)',
    registroMinMidi: 40,
    registroMaxMidi: 89,
    registroTexto: 'Mi2 – Fa6',
    timbre: 'brass_low',
    midiProgram: 60,
    esPercusion: false,
  },
  {
    id: 'cat-trombon-bajo',
    codigo: 'TRB',
    nombre: 'Trombón Bajo (Do)',
    familia: 'Viento Metal',
    claveDefecto: 'fa',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Do (No transpositor)',
    registroMinMidi: 36,
    registroMaxMidi: 72,
    registroTexto: 'Do2 – Do5',
    timbre: 'brass_low',
    midiProgram: 57,
    esPercusion: false,
  },
  {
    id: 'cat-trompa-baritono',
    codigo: 'TRH',
    nombre: 'Trompa Barítono en Si bemol (B♭)',
    familia: 'Viento Metal',
    claveDefecto: 'sol',
    semitonosTransposicion: 2,
    tonalidadLabel: 'Si♭ (+2 semitonos)',
    registroMinMidi: 40,
    registroMaxMidi: 77,
    registroTexto: 'Mi2 – Fa5',
    timbre: 'brass_low',
    midiProgram: 58,
    esPercusion: false,
  },
  {
    id: 'cat-timbal',
    codigo: 'TMP',
    nombre: 'Timbal Sinfónico',
    familia: 'Percusión',
    claveDefecto: 'fa',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Percusión Afinada',
    registroMinMidi: 40,
    registroMaxMidi: 64,
    registroTexto: 'Mi2 – Mi4 (afinación variable)',
    timbre: 'timpani',
    midiProgram: 47,
    esPercusion: true,
  },
  {
    id: 'cat-xilofono',
    codigo: 'XYL',
    nombre: 'Xilófono',
    familia: 'Percusión',
    claveDefecto: 'sol',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Percusión Afinada',
    registroMinMidi: 65,
    registroMaxMidi: 100,
    registroTexto: 'Fa4 – Mi7',
    timbre: 'mallet',
    midiProgram: 13,
    esPercusion: true,
  },
  {
    id: 'cat-vibrafono',
    codigo: 'VIB',
    nombre: 'Vibráfono',
    familia: 'Percusión',
    claveDefecto: 'sol',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Percusión Afinada',
    registroMinMidi: 53,
    registroMaxMidi: 89,
    registroTexto: 'Fa3 – Fa6',
    timbre: 'mallet',
    midiProgram: 11,
    esPercusion: true,
  },
  {
    id: 'cat-campanas',
    codigo: 'TUB',
    nombre: 'Campanas Tubulares',
    familia: 'Percusión',
    claveDefecto: 'sol',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Percusión Afinada',
    registroMinMidi: 60,
    registroMaxMidi: 89,
    registroTexto: 'Do4 – Fa6',
    timbre: 'mallet',
    midiProgram: 14,
    esPercusion: true,
  },
  {
    id: 'cat-multitenor',
    codigo: 'TEN',
    nombre: 'Multitenor / Tenor Drum',
    familia: 'Percusión',
    claveDefecto: 'percusion',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Percusión (6–8 tambores)',
    registroMinMidi: 45,
    registroMaxMidi: 72,
    registroTexto: 'Spock – Tambores 1-4',
    timbre: 'tenor_drum',
    midiProgram: 117,
    esPercusion: true,
  },
  {
    id: 'cat-triangulo',
    codigo: 'TRG',
    nombre: 'Triángulo / Crótalos',
    familia: 'Percusión',
    claveDefecto: 'percusion',
    semitonosTransposicion: 0,
    tonalidadLabel: 'Percusión (Metal agudo)',
    registroMinMidi: 72,
    registroMaxMidi: 96,
    registroTexto: 'Abierto / Cerrado',
    timbre: 'triangle',
    midiProgram: 112,
    esPercusion: true,
  },
];
export const DURACION_EN_NEGRAS: Record<FiguraDuracion, number> = {
  redonda: 4.0,
  blanca: 2.0,
  negra: 1.0,
  corchea: 0.5,
  semicorchea: 0.25,
  fusa: 0.125,
  semifusa: 0.0625,
};
export const DURACION_LABELS: Record<
  FiguraDuracion,
  { nombre: string; simbolo: string; fraccion: string }
> = {
  redonda: { nombre: 'Redonda', simbolo: '𝅝', fraccion: '4 tiempos' },
  blanca: { nombre: 'Blanca', simbolo: '𝅗𝅥', fraccion: '2 tiempos' },
  negra: { nombre: 'Negra', simbolo: '♩', fraccion: '1 tiempo' },
  corchea: { nombre: 'Corchea', simbolo: '♪', fraccion: '1/2 tiempo' },
  semicorchea: { nombre: 'Semicorchea', simbolo: '♬', fraccion: '1/4 tiempo' },
  fusa: { nombre: 'Fusa', simbolo: '𝅘𝅥𝅯', fraccion: '1/8 tiempo' },
  semifusa: { nombre: 'Semifusa', simbolo: '𝅘𝅥𝅰', fraccion: '1/16 tiempo' },
};
export const TONALIDADES_QUINTAS: Array<{
  quintas: number;
  nombre: string;
  alteracionesTexto: string;
}> = [
  { quintas: -4, nombre: 'La♭ Mayor / Fa menor', alteracionesTexto: '4♭ (Si♭, Mi♭, La♭, Re♭)' },
  { quintas: -3, nombre: 'Mi♭ Mayor / Do menor', alteracionesTexto: '3♭ (Si♭, Mi♭, La♭)' },
  { quintas: -2, nombre: 'Si♭ Mayor / Sol menor', alteracionesTexto: '2♭ (Si♭, Mi♭)' },
  { quintas: -1, nombre: 'Fa Mayor / Re menor', alteracionesTexto: '1♭ (Si♭)' },
  { quintas: 0, nombre: 'Do Mayor / La menor', alteracionesTexto: 'Sin alteraciones (♮)' },
  { quintas: 1, nombre: 'Sol Mayor / Mi menor', alteracionesTexto: '1♯ (Fa♯)' },
  { quintas: 2, nombre: 'Re Mayor / Si menor', alteracionesTexto: '2♯ (Fa♯, Do♯)' },
  { quintas: 3, nombre: 'La Mayor / Fa♯ menor', alteracionesTexto: '3♯ (Fa♯, Do♯, Sol♯)' },
  { quintas: 4, nombre: 'Mi Mayor / Do♯ menor', alteracionesTexto: '4♯ (Fa♯, Do♯, Sol♯, Re♯)' },
];
export function calculateEventDurationBeats(ev: NotaEventoPartitura): number {
  let base = DURACION_EN_NEGRAS[ev.duracion] || 1;
  if (ev.puntillo) base *= 1.5;
  if (ev.tresillo) base *= 2 / 3;
  return Number(base.toFixed(4));
}
export function getBeatsPerMeasure(indicacionCompas: string): number {
  const [numStr, denStr] = (indicacionCompas || '4/4').split('/');
  const num = Number(numStr) || 4;
  const den = Number(denStr) || 4;
  return num * (4 / den);
}
/**
 * Capacidad REAL en pulsos (negras) de un compás concreto.
 * El primer compás puede ser una anacrusa (incompleto) si la composición lo indica.
 */
export function getMeasureCapacityBeats(
  comp: { indicacionCompas: string; anacrusaPulsos?: number },
  measureNumber: number
): number {
  const full = getBeatsPerMeasure(comp.indicacionCompas);
  if (measureNumber === 1 && comp.anacrusaPulsos && comp.anacrusaPulsos > 0) {
    return Math.min(full, Math.max(0.25, comp.anacrusaPulsos));
  }
  return full;
}
/** Pulsos ocupados por una lista de eventos (incluye silencios y duraciones con puntillo/tresillo). */
export function getUsedBeats(events: NotaEventoPartitura[] | undefined): number {
  return (events || []).reduce(
    (maxBeat, ev) => Math.max(maxBeat, ev.pulsoInicio + calculateEventDurationBeats(ev)),
    0
  );
}
/** Detecta solapamientos (dos eventos que se pisan) dentro de un compás. */
export function findOverlaps(
  events: NotaEventoPartitura[] | undefined
): Array<[NotaEventoPartitura, NotaEventoPartitura]> {
  const sorted = [...(events || [])].sort((a, b) => a.pulsoInicio - b.pulsoInicio);
  const out: Array<[NotaEventoPartitura, NotaEventoPartitura]> = [];
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    if (sorted[i].pulsoInicio < prev.pulsoInicio + calculateEventDurationBeats(prev) - 0.001) {
      out.push([prev, sorted[i]]);
    }
  }
  return out;
}
export const FIGURAS_ORDENADAS: FiguraDuracion[] = [
  'redonda',
  'blanca',
  'negra',
  'corchea',
  'semicorchea',
  'fusa',
  'semifusa',
];
/**
 * Devuelve la figura MÁS LARGA que cabe en el espacio disponible (en negras).
 * Si ni la semifusa cabe, devuelve null.
 */
export function largestFigureFitting(
  availableBeats: number,
  allowPuntillo = false
): { duracion: FiguraDuracion; puntillo: boolean } | null {
  for (const fig of FIGURAS_ORDENADAS) {
    const beats = DURACION_EN_NEGRAS[fig];
    if (beats <= availableBeats + 0.001) return { duracion: fig, puntillo: false };
    if (allowPuntillo && beats * 1.5 <= availableBeats + 0.001) {
      return { duracion: fig, puntillo: true };
    }
  }
  return null;
}
/** Nombre legible del pulso (p. ej. "2.5" -> "2½"), útil en indicadores de capacidad. */
export function formatBeatsLabel(beats: number): string {
  const rounded = Math.round(beats * 100) / 100;
  const whole = Math.floor(rounded);
  const quarterPart = Math.round((rounded - whole) * 4); // cuartos de pulso
  const symbols: Record<number, string> = { 1: '¼', 2: '½', 3: '¾' };
  if (quarterPart === 0) return `${whole}`;
  if (symbols[quarterPart]) return `${whole === 0 ? '' : whole}${symbols[quarterPart]}`;
  return `${rounded}`;
}
/**
 * Calculates the transposed Key Signature (in fifths, -6..+6) given the Concert Key
 * and the instrument's semitone transposition.
 */
export function transposeKeySignatureFifths(
  concertFifths: number,
  semitonosTransposicion: number
): number {
  const mod = ((semitonosTransposicion % 12) + 12) % 12;
  // Map semitone transposition to circle-of-fifths shift:
  // +2 semitones (Bb inst) -> +2 fifths (adds 2 sharps / removes 2 flats)
  // +9 semitones (Eb inst) -> +3 fifths (adds 3 sharps / removes 3 flats)
  // +7 semitones (F inst)  -> +1 fifth  (adds 1 sharp / removes 1 flat)
  const fifthShiftMap: Record<number, number> = {
    0: 0,
    1: -5,
    2: 2,
    3: -3,
    4: 4,
    5: -1,
    6: 6,
    7: 1,
    8: -4,
    9: 3,
    10: -2,
    11: 5,
  };
  const shift = fifthShiftMap[mod] ?? 0;
  let result = concertFifths + shift;
  if (result > 6) result -= 12;
  if (result < -6) result += 12;
  return result;
}
const NOTE_NAMES_FLAT = ['Do', 'Re♭', 'Re', 'Mi♭', 'Mi', 'Fa', 'Sol♭', 'Sol', 'La♭', 'La', 'Si♭', 'Si'];
const NOTE_NAMES_SHARP = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
const EN_STEPS_FLAT = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6]; // C=0, D=1, E=2, F=3, G=4, A=5, B=6
const EN_STEPS_SHARP = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
export function midiToPitchInfo(
  midi: number,
  preferFlats = true
): {
  noteNameEs: string;
  octave: number;
  diatonicStepFromC0: number;
  accidental: AlteracionNota;
  frequencyHz: number;
} {
  const clamped = Math.max(24, Math.min(108, Math.round(midi)));
  const pc = ((clamped % 12) + 12) % 12;
  const octave = Math.floor(clamped / 12) - 1;
  const name = preferFlats ? NOTE_NAMES_FLAT[pc] : NOTE_NAMES_SHARP[pc];
  const stepInOctave = preferFlats ? EN_STEPS_FLAT[pc] : EN_STEPS_SHARP[pc];
  const diatonicStepFromC0 = octave * 7 + stepInOctave;
  let accidental: AlteracionNota = 'ninguna';
  if (name.includes('♯')) accidental = 'sostenido';
  else if (name.includes('♭')) accidental = 'bemol';
  const frequencyHz = 440 * Math.pow(2, (clamped - 69) / 12);
  return {
    noteNameEs: `${name}${octave}`,
    octave,
    diatonicStepFromC0,
    accidental,
    frequencyHz,
  };
}
/**
 * Computes the vertical staff position (in half-space steps relative to the bottom line of the 5-line staff).
 * Bottom line = step 0, first space = step 1, second line = step 2 ... top (5th) line = step 8.
 * Values < 0 or > 8 require ledger lines (líneas adicionales)!
 */
export function getStaffStepForMidi(
  midi: number,
  clave: ClaveMusical,
  preferFlats = true
): number {
  if (clave === 'percusion') {
    // Center snare on space 4 (middle line), bass drum on space 2, cymbal on line 6
    if (midi >= 63) return 6;
    if (midi <= 58) return 2;
    return 4;
  }
  const info = midiToPitchInfo(midi, preferFlats);
  // Reference bottom line diatonicStepFromC0:
  // Treble clef (Sol): bottom line is E4 -> octave 4 * 7 + 2 = 30
  // Bass clef (Fa): bottom line is G2 -> octave 2 * 7 + 4 = 18
  // Alto clef (Do 3ra): bottom line is F3 -> octave 3 * 7 + 3 = 24
  const bottomLineRef = clave === 'sol' ? 30 : clave === 'fa' ? 18 : 24;
  return info.diatonicStepFromC0 - bottomLineRef;
}
/**
 * Converts a clicked vertical staff step (-4..12) back into a Concert Pitch MIDI number,
 * taking into account the staff's clef and whether the editor is currently in Transposed View!
 */
export function staffStepToConcertMidi(
  staffStep: number,
  clave: ClaveMusical,
  semitonosTransposicion: number,
  isTransposedView: boolean
): number {
  if (clave === 'percusion') {
    if (staffStep >= 6) return 64;
    if (staffStep <= 2) return 57;
    return 60;
  }
  const bottomLineRef = clave === 'sol' ? 30 : clave === 'fa' ? 18 : 24;
  const targetDiatonicStep = bottomLineRef + Math.round(staffStep);
  const octave = Math.floor(targetDiatonicStep / 7);
  const stepInOctave = ((targetDiatonicStep % 7) + 7) % 7;
  const diatonicToSemitone = [0, 2, 4, 5, 7, 9, 11];
  const writtenMidi = (octave + 1) * 12 + diatonicToSemitone[stepInOctave];
  if (isTransposedView) {
    return writtenMidi - semitonosTransposicion;
  }
  return writtenMidi;
}
// =============================================================================
// REAL BINARY MIDI (.MID) STANDARD MIDI FILE (SMF FORMAT 1) GENERATOR
// =============================================================================
function writeVarLen(value: number): number[] {
  let buffer = value & 0x7f;
  const bytes: number[] = [];
  while ((value >>= 7) > 0) {
    buffer <<= 8;
    buffer |= (value & 0x7f) | 0x80;
  }
  while (true) {
    bytes.push(buffer & 0xff);
    if (buffer & 0x80) buffer >>= 8;
    else break;
  }
  return bytes;
}
function int32Bytes(val: number): number[] {
  return [(val >> 24) & 0xff, (val >> 16) & 0xff, (val >> 8) & 0xff, val & 0xff];
}
function int16Bytes(val: number): number[] {
  return [(val >> 8) & 0xff, val & 0xff];
}
export function exportCompositionToMidiBlob(comp: ComposicionMusical): Blob {
  const ticksPerBeat = 480;
  const tracks: Uint8Array[] = [];
  // Track 0: Tempo & Time Signature Meta Track
  const t0: number[] = [];
  const usPerBeat = Math.round(60000000 / Math.max(40, comp.bpm || 120));
  // Tempo Meta Event: 00 FF 51 03 tt tt tt
  t0.push(
    0x00,
    0xff,
    0x51,
    0x03,
    (usPerBeat >> 16) & 0xff,
    (usPerBeat >> 8) & 0xff,
    usPerBeat & 0xff
  );
  // End of track: 00 FF 2F 00
  t0.push(0x00, 0xff, 0x2f, 0x00);
  const t0Header = [0x4d, 0x54, 0x72, 0x6b, ...int32Bytes(t0.length)];
  tracks.push(new Uint8Array([...t0Header, ...t0]));
  const beatsPerMeasure = getBeatsPerMeasure(comp.indicacionCompas);
  comp.pentagramas.forEach((staff, sIdx) => {
    const tBytes: number[] = [];
    const channel = staff.esPercusion ? 9 : sIdx % 8; // Channel 10 (index 9) for percussion
    // Program change
    if (!staff.esPercusion) {
      tBytes.push(0x00, 0xc0 | channel, (staff.midiProgram || 56) & 0x7f);
    }
    // Collect all note events sorted by tick
    const rawEvents: Array<{ tick: number; type: 'on' | 'off'; pitch: number; vel: number }> = [];
    comp.compases.forEach((m, mIdx) => {
      const measureOffsetBeats = mIdx * beatsPerMeasure;
      const notes = staff.notasPorCompas[m.numero] || [];
      notes.forEach((ev) => {
        if (ev.esSilencio) return;
        const startTick = Math.round((measureOffsetBeats + ev.pulsoInicio) * ticksPerBeat);
        const durTicks = Math.max(
          40,
          Math.round(calculateEventDurationBeats(ev) * ticksPerBeat * 0.92)
        );
        const pitch = staff.esPercusion
          ? ev.midiConcierto >= 63
            ? 49
            : ev.midiConcierto <= 58
            ? 36
            : 38
          : Math.max(24, Math.min(108, ev.midiConcierto));
        rawEvents.push({ tick: startTick, type: 'on', pitch, vel: 96 });
        rawEvents.push({ tick: startTick + durTicks, type: 'off', pitch, vel: 0 });
      });
    });
    rawEvents.sort((a, b) => a.tick - b.tick || (a.type === 'off' ? -1 : 1));
    let lastTick = 0;
    rawEvents.forEach((ev) => {
      const delta = Math.max(0, ev.tick - lastTick);
      lastTick = ev.tick;
      tBytes.push(...writeVarLen(delta));
      if (ev.type === 'on') {
        tBytes.push(0x90 | channel, ev.pitch & 0x7f, ev.vel & 0x7f);
      } else {
        tBytes.push(0x80 | channel, ev.pitch & 0x7f, 0x00);
      }
    });
    // End of track
    tBytes.push(0x00, 0xff, 0x2f, 0x00);
    const trkHeader = [0x4d, 0x54, 0x72, 0x6b, ...int32Bytes(tBytes.length)];
    tracks.push(new Uint8Array([...trkHeader, ...tBytes]));
  });
  // Header chunk MThd
  const header = new Uint8Array([
    0x4d,
    0x54,
    0x68,
    0x64,
    0x00,
    0x00,
    0x00,
    0x06,
    ...int16Bytes(1), // Format 1
    ...int16Bytes(tracks.length),
    ...int16Bytes(ticksPerBeat),
  ]);
  return new Blob([header, ...tracks], { type: 'audio/midi' });
}
// =============================================================================
// MUSICXML 4.0 EXPORT & IMPORT ENGINE
// =============================================================================
export function exportCompositionToMusicXML(
  comp: ComposicionMusical,
  transposedExport = true
): string {
  const [beats, beatType] = (comp.indicacionCompas || '4/4').split('/');
  const divisions = 16; // 16 divisions per quarter note (supports down to 64th notes)
  const durationToXmlType: Record<FiguraDuracion, string> = {
    redonda: 'whole',
    blanca: 'half',
    negra: 'quarter',
    corchea: 'eighth',
    semicorchea: '16th',
    fusa: '32nd',
    semifusa: '64th',
  };
  const stepNames = ['C', 'C', 'D', 'E', 'E', 'F', 'F', 'G', 'A', 'A', 'B', 'B'];
  const stepAlters = [0, 1, 0, -1, 0, 0, 1, 0, -1, 0, -1, 0];
  const partListXml = comp.pentagramas
    .map(
      (st, idx) => `    <score-part id="P${idx + 1}">
      <part-name>${st.nombreMostrar}</part-name>
      <part-abbreviation>${st.abreviatura}</part-abbreviation>
    </score-part>`
    )
    .join('\n');
  const partsXml = comp.pentagramas
    .map((st, idx) => {
      const fifths = transposedExport
        ? transposeKeySignatureFifths(comp.tonalidadConcierto, st.semitonosTransposicion)
        : comp.tonalidadConcierto;
      const clefSign = st.clave === 'fa' ? 'F' : st.clave === 'do' ? 'C' : st.clave === 'percusion' ? 'percussion' : 'G';
      const clefLine = st.clave === 'fa' ? 4 : st.clave === 'do' ? 3 : 2;
      const measuresXml = comp.compases
        .map((m, mIdx) => {
          const attrs =
            mIdx === 0
              ? `      <attributes>
        <divisions>${divisions}</divisions>
        <key><fifths>${fifths}</fifths></key>
        <time><beats>${beats || 4}</beats><beat-type>${beatType || 4}</beat-type></time>
        <clef><sign>${clefSign}</sign><line>${clefLine}</line></clef>
      </attributes>`
              : '';
          const notes = st.notasPorCompas[m.numero] || [];
          const notesXml = notes
            .map((ev) => {
              const durDivs = Math.max(1, Math.round(calculateEventDurationBeats(ev) * divisions));
              const xmlType = durationToXmlType[ev.duracion] || 'quarter';
              const dotTag = ev.puntillo ? '\n        <dot/>' : '';
              if (ev.esSilencio) {
                return `      <note>
        <rest/>
        <duration>${durDivs}</duration>
        <type>${xmlType}</type>${dotTag}
      </note>`;
              }
              const displayMidi = transposedExport
                ? ev.midiConcierto + st.semitonosTransposicion
                : ev.midiConcierto;
              const pc = ((displayMidi % 12) + 12) % 12;
              const octave = Math.floor(displayMidi / 12) - 1;
              const step = stepNames[pc];
              const alter = stepAlters[pc];
              return `      <note>
        <pitch>
          <step>${step}</step>${alter !== 0 ? `\n          <alter>${alter}</alter>` : ''}
          <octave>${octave}</octave>
        </pitch>
        <duration>${durDivs}</duration>
        <type>${xmlType}</type>${dotTag}
      </note>`;
            })
            .join('\n');
          return `    <measure number="${m.numero}">
${attrs}
${notesXml}
    </measure>`;
        })
        .join('\n');
      return `  <part id="P${idx + 1}">
${measuresXml}
  </part>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="4.0">
  <work>
    <work-title>${comp.titulo}</work-title>
  </work>
  <identification>
    <creator type="composer">${comp.compositor}</creator>
    <creator type="arranger">${comp.arreglista}</creator>
  </identification>
  <part-list>
${partListXml}
  </part-list>
${partsXml}
</score-partwise>`;
}
export function parseMusicXMLToComposition(
  xmlText: string,
  bandaId: string
): { ok: boolean; composition?: ComposicionMusical; error?: string } {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlText, 'application/xml');
    const parserError = doc.querySelector('parsererror');
    if (parserError) {
      return {
        ok: false,
        error: 'El archivo XML contiene errores de sintaxis y no es un documento MusicXML válido.',
      };
    }
    const scorePartwise = doc.querySelector('score-partwise');
    if (!scorePartwise) {
      return {
        ok: false,
        error: 'El archivo XML no contiene la etiqueta raíz <score-partwise> requerida por MusicXML.',
      };
    }
    const title =
      doc.querySelector('work-title')?.textContent?.trim() ||
      doc.querySelector('movement-title')?.textContent?.trim() ||
      'Partitura Importada MusicXML';
    const composer =
      doc.querySelector('creator[type="composer"]')?.textContent?.trim() ||
      'Compositor MusicXML';
    const scoreParts = Array.from(doc.querySelectorAll('part-list > score-part'));
    const partElements = Array.from(doc.querySelectorAll('score-partwise > part'));
    if (partElements.length === 0) {
      return { ok: false, error: 'El archivo MusicXML no contiene pentagramas (<part>).' };
    }
    let maxMeasures = 4;
    let detectedFifths = -2;
    let detectedTime = '4/4';
    const pentagramas: PentagramaInstrumento[] = partElements.map((partEl, pIdx) => {
      const partId = partEl.getAttribute('id') || `P${pIdx + 1}`;
      const scorePart = scoreParts.find((sp) => sp.getAttribute('id') === partId);
      const partName =
        scorePart?.querySelector('part-name')?.textContent?.trim() ||
        `Instrumento ${pIdx + 1}`;
      // Match catalog instrument by name
      const matchedCat =
        CATALOGO_INSTRUMENTOS_BANDA.find((c) =>
          partName.toLowerCase().includes(c.nombre.split(' ')[0].toLowerCase())
        ) || CATALOGO_INSTRUMENTOS_BANDA[0];
      const measures = Array.from(partEl.querySelectorAll('measure'));
      maxMeasures = Math.max(maxMeasures, measures.length);
      const notasPorCompas: Record<number, NotaEventoPartitura[]> = {};
      measures.forEach((mEl, mIdx) => {
        const mNum = mIdx + 1;
        const fifthsEl = mEl.querySelector('attributes > key > fifths');
        if (fifthsEl && pIdx === 0 && mIdx === 0) {
          detectedFifths = Number(fifthsEl.textContent) || 0;
        }
        const beatsEl = mEl.querySelector('attributes > time > beats');
        const beatTypeEl = mEl.querySelector('attributes > time > beat-type');
        if (beatsEl && beatTypeEl && pIdx === 0 && mIdx === 0) {
          detectedTime = `${beatsEl.textContent}/${beatTypeEl.textContent}`;
        }
        const noteEls = Array.from(mEl.querySelectorAll('note'));
        let runningBeat = 0;
        const list: NotaEventoPartitura[] = [];
        noteEls.forEach((nEl, nIdx) => {
          const isRest = Boolean(nEl.querySelector('rest'));
          const typeText = nEl.querySelector('type')?.textContent?.trim() || 'quarter';
          const typeMap: Record<string, FiguraDuracion> = {
            whole: 'redonda',
            half: 'blanca',
            quarter: 'negra',
            eighth: 'corchea',
            '16th': 'semicorchea',
            '32nd': 'fusa',
            '64th': 'semifusa',
          };
          const duracion = typeMap[typeText] || 'negra';
          const puntillo = Boolean(nEl.querySelector('dot'));
          let midiConcierto = 70;
          if (!isRest) {
            const step = nEl.querySelector('pitch > step')?.textContent?.trim() || 'C';
            const alter = Number(nEl.querySelector('pitch > alter')?.textContent || '0');
            const octave = Number(nEl.querySelector('pitch > octave')?.textContent || '4');
            const stepMap: Record<string, number> = {
              C: 0,
              D: 2,
              E: 4,
              F: 5,
              G: 7,
              A: 9,
              B: 11,
            };
            const writtenMidi = (octave + 1) * 12 + (stepMap[step] ?? 0) + alter;
            midiConcierto = writtenMidi - matchedCat.semitonosTransposicion;
          }
          const ev: NotaEventoPartitura = {
            id: `xml-n-${pIdx}-${mNum}-${nIdx}`,
            pulsoInicio: Number(runningBeat.toFixed(3)),
            duracion,
            esSilencio: isRest,
            midiConcierto,
            puntillo,
          };
          list.push(ev);
          runningBeat += calculateEventDurationBeats(ev);
        });
        notasPorCompas[mNum] = list;
      });
      return {
        id: `st-xml-${Date.now()}-${pIdx}`,
        instrumentoId: matchedCat.id,
        nombreMostrar: partName,
        abreviatura: partName.slice(0, 4).toUpperCase(),
        clave: matchedCat.claveDefecto,
        semitonosTransposicion: matchedCat.semitonosTransposicion,
        esPercusion: matchedCat.esPercusion,
        timbre: matchedCat.timbre,
        midiProgram: matchedCat.midiProgram,
        volumen: 90,
        mute: false,
        solo: false,
        notasPorCompas,
      };
    });
    const compases: CompasMetadata[] = Array.from({ length: maxMeasures }).map((_, i) => ({
      numero: i + 1,
      barraInicio: i === 0 ? 'simple' : undefined,
      barraFin: i === maxMeasures - 1 ? 'final' : 'simple',
    }));
    const composition: ComposicionMusical = {
      id: `comp-${Date.now()}`,
      bandaId,
      titulo: title,
      subtitulo: 'Importado desde MusicXML 4.0',
      compositor: composer,
      arreglista: 'Importación MARCHCORE',
      descripcion: 'Partitura importada y validada mediante el motor MusicXML.',
      observaciones: '',
      genero: 'Obra Sinfónica',
      dificultad: 'Grado 3 (Intermedio)',
      carpeta: 'Importaciones MusicXML',
      fechaCreacion: new Date().toISOString().slice(0, 10),
      actualizadoEn: new Date().toLocaleString('es-ES'),
      autor: 'Instructor MBM',
      tonalidadConcierto: detectedFifths,
      indicacionCompas: detectedTime,
      bpm: 120,
      compases,
      pentagramas,
    };
    return { ok: true, composition };
  } catch (err) {
    return { ok: false, error: `Error al procesar archivo MusicXML: ${String(err)}` };
  }
}
