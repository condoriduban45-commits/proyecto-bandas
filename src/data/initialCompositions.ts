import { ComposicionMusical } from '../utils/musicTheoryEngine';
export const INITIAL_COMPOSICIONES: ComposicionMusical[] = [
  {
    id: 'comp-01',
    bandaId: 'banda-1',
    titulo: 'Fanfarria Imperial "Águilas del Illimani"',
    subtitulo: 'Score Oficial de Apertura para Vientos y Batería de Marcha',
    compositor: 'Mtro. Alejandro Valdivia',
    arreglista: 'Prof. Valeria Montenegro',
    descripcion: 'Arreglo completo a 5 voces instrumentales (Trompeta Si♭, Saxofón Alto Mi♭, Clarinete Si♭, Trombón Do y Redoblante de Marcha) con dinámicas, articulaciones, ligaduras y casillas de repetición.',
    observaciones: 'Ejecutar con articulación marcato en los metales. Revisar transposición automática en Si♭ y Mi♭.',
    genero: 'Fanfarria de Apertura',
    dificultad: 'Grado 3 (Intermedio)',
    carpeta: 'Repertorio Oficial Campeonato 2026',
    fechaCreacion: '2026-10-15',
    actualizadoEn: '2026-11-27 10:00',
    autor: 'Mtro. Alejandro Valdivia',
    tonalidadConcierto: -2, // Si bemol Mayor (2 bemoles en concierto)
    indicacionCompas: '4/4',
    bpm: 128,
    compases: [
      { numero: 1, barraInicio: 'repeticion_inicio', barraFin: 'simple', textoExpresion: 'Maestoso (♩=128)' },
      { numero: 2, barraFin: 'simple' },
      { numero: 3, barraFin: 'simple', navegacion: 'casilla_1' },
      { numero: 4, barraFin: 'repeticion_fin', navegacion: 'casilla_2' },
      { numero: 5, barraFin: 'doble', textoExpresion: 'Sección B — Lírico' },
      { numero: 6, barraFin: 'final', navegacion: 'fine' },
    ],
    pentagramas: [
      {
        id: 'st-trp-1',
        instrumentoId: 'cat-trompeta-bb',
        nombreMostrar: '1.ª Trompeta en Si♭',
        abreviatura: 'Trp. B♭',
        clave: 'sol',
        semitonosTransposicion: 2,
        esPercusion: false,
        timbre: 'brass_high',
        midiProgram: 56,
        volumen: 95,
        mute: false,
        solo: false,
        notasPorCompas: {
          1: [
            { id: 'n-t1', pulsoInicio: 0, duracion: 'negra', esSilencio: false, midiConcierto: 70, dinamica: 'ff', articulacion: 'marcato'}, // Bb4 concert -> C5 written
            { id: 'n-t2', pulsoInicio: 1, duracion: 'negra', esSilencio: false, midiConcierto: 74, articulacion: 'acento' }, // D5 concert -> E5 written
            { id: 'n-t3', pulsoInicio: 2, duracion: 'blanca', esSilencio: false, midiConcierto: 77, puntillo: false, ligadura: true }, // F5 concert -> G5 written
          ],
          2: [
            { id: 'n-t4', pulsoInicio: 0, duracion: 'corchea', esSilencio: false, midiConcierto: 75, dinamica: 'f' }, // Eb5
            { id: 'n-t5', pulsoInicio: 0.5, duracion: 'corchea', esSilencio: false, midiConcierto: 74 }, // D5
            { id: 'n-t6', pulsoInicio: 1, duracion: 'negra', esSilencio: false, midiConcierto: 72 }, // C5
            { id: 'n-t7', pulsoInicio: 2, duracion: 'blanca', esSilencio: false, midiConcierto: 74, articulacion: 'tenuto' }, // D5
          ],
          3: [
            { id: 'n-t8', pulsoInicio: 0, duracion: 'negra', esSilencio: false, midiConcierto: 70, dinamica: 'mf' },
            { id: 'n-t9', pulsoInicio: 1, duracion: 'negra', esSilencio: true, midiConcierto: 70 },
            { id: 'n-t10', pulsoInicio: 2, duracion: 'negra', esSilencio: false, midiConcierto: 72 },
            { id: 'n-t11', pulsoInicio: 3, duracion: 'negra', esSilencio: false, midiConcierto: 74 },
          ],
          4: [
            { id: 'n-t12', pulsoInicio: 0, duracion: 'blanca', esSilencio: false, midiConcierto: 77, puntillo: true, dinamica: 'ff' },
            { id: 'n-t13', pulsoInicio: 3, duracion: 'negra', esSilencio: false, midiConcierto: 79, articulacion: 'marcato' },
          ],
          5: [
            { id: 'n-t14', pulsoInicio: 0, duracion: 'blanca', esSilencio: false, midiConcierto: 75, dinamica: 'mp', ligadura: true },
            { id: 'n-t15', pulsoInicio: 2, duracion: 'blanca', esSilencio: false, midiConcierto: 74 },
          ],
          6: [
            { id: 'n-t16', pulsoInicio: 0, duracion: 'redonda', esSilencio: false, midiConcierto: 82, dinamica: 'fff', articulacion:'calderon' }, // Bb5
          ],
        },
      },
      {
        id: 'st-sax-1',
        instrumentoId: 'cat-sax-alto',
        nombreMostrar: 'Saxofón Alto en Mi♭',
        abreviatura: 'Sax. E♭',
        clave: 'sol',
        semitonosTransposicion: 9,
        esPercusion: false,
        timbre: 'woodwind_reed',
        midiProgram: 65,
        volumen: 88,
        mute: false,
        solo: false,
        notasPorCompas: {
          1: [
            { id: 'n-s1', pulsoInicio: 0, duracion: 'negra', esSilencio: false, midiConcierto: 62, dinamica: 'f' }, // D4 concert -> B4 written
            { id: 'n-s2', pulsoInicio: 1, duracion: 'negra', esSilencio: false, midiConcierto: 65 }, // F4 concert -> D5 written
            { id: 'n-s3', pulsoInicio: 2, duracion: 'blanca', esSilencio: false, midiConcierto: 70 }, // Bb4 concert -> G5 written
          ],
          2: [
            { id: 'n-s4', pulsoInicio: 0, duracion: 'negra', esSilencio: false, midiConcierto: 67 },
            { id: 'n-s5', pulsoInicio: 1, duracion: 'negra', esSilencio: false, midiConcierto: 65 },
            { id: 'n-s6', pulsoInicio: 2, duracion: 'blanca', esSilencio: false, midiConcierto: 65 },
          ],
          3: [
            { id: 'n-s7', pulsoInicio: 0, duracion: 'blanca', esSilencio: false, midiConcierto: 63, dinamica: 'mf' },
            { id: 'n-s8', pulsoInicio: 2, duracion: 'blanca', esSilencio: false, midiConcierto: 65 },
          ],
          4: [
            { id: 'n-s9', pulsoInicio: 0, duracion: 'redonda', esSilencio: false, midiConcierto: 70, dinamica: 'ff' },
          ],
          5: [
            { id: 'n-s10', pulsoInicio: 0, duracion: 'blanca', esSilencio: false, midiConcierto: 67, dinamica: 'mp' },
            { id: 'n-s11', pulsoInicio: 2, duracion: 'blanca', esSilencio: false, midiConcierto: 65 },
          ],
          6: [
            { id: 'n-s12', pulsoInicio: 0, duracion: 'redonda', esSilencio: false, midiConcierto: 70, dinamica: 'fff', articulacion:'calderon' },
          ],
        },
      },
      {
        id: 'st-clr-1',
        instrumentoId: 'cat-clarinete-bb',
        nombreMostrar: 'Clarinete 1.° en Si♭',
        abreviatura: 'Cl. B♭',
        clave: 'sol',
        semitonosTransposicion: 2,
        esPercusion: false,
        timbre: 'woodwind_reed',
        midiProgram: 71,
        volumen: 85,
        mute: false,
        solo: false,
        notasPorCompas: {
          1: [
            { id: 'n-c1', pulsoInicio: 0, duracion: 'corchea', esSilencio: false, midiConcierto: 74, dinamica: 'f' },
            { id: 'n-c2', pulsoInicio: 0.5, duracion: 'corchea', esSilencio: false, midiConcierto: 75 },
            { id: 'n-c3', pulsoInicio: 1, duracion: 'negra', esSilencio: false, midiConcierto: 77 },
            { id: 'n-c4', pulsoInicio: 2, duracion: 'blanca', esSilencio: false, midiConcierto: 82 },
          ],
          2: [
            { id: 'n-c5', pulsoInicio: 0, duracion: 'blanca', esSilencio: false, midiConcierto: 79 },
            { id: 'n-c6', pulsoInicio: 2, duracion: 'blanca', esSilencio: false, midiConcierto: 77 },
          ],
          3: [
            { id: 'n-c7', pulsoInicio: 0, duracion: 'negra', esSilencio: false, midiConcierto: 75 },
            { id: 'n-c8', pulsoInicio: 1, duracion: 'negra', esSilencio: false, midiConcierto: 74 },
            { id: 'n-c9', pulsoInicio: 2, duracion: 'blanca', esSilencio: false, midiConcierto: 72 },
          ],
          4: [
            { id: 'n-c10', pulsoInicio: 0, duracion: 'redonda', esSilencio: false, midiConcierto: 74, dinamica: 'ff' },
          ],
          5: [
            { id: 'n-c11', pulsoInicio: 0, duracion: 'blanca', esSilencio: false, midiConcierto: 72, dinamica: 'p' },
            { id: 'n-c12', pulsoInicio: 2, duracion: 'blanca', esSilencio: false, midiConcierto: 74 },
          ],
          6: [
            { id: 'n-c13', pulsoInicio: 0, duracion: 'redonda', esSilencio: false, midiConcierto: 82, dinamica: 'fff', articulacion:'calderon' },
          ],
        },
      },
      {
        id: 'st-trb-1',
        instrumentoId: 'cat-trombon',
        nombreMostrar: 'Trombón Tenor (Do)',
        abreviatura: 'Trb.',
        clave: 'fa',
        semitonosTransposicion: 0,
        esPercusion: false,
        timbre: 'brass_low',
        midiProgram: 57,
        volumen: 92,
        mute: false,
        solo: false,
        notasPorCompas: {
          1: [
            { id: 'n-tb1', pulsoInicio: 0, duracion: 'blanca', esSilencio: false, midiConcierto: 46, dinamica: 'ff', articulacion: 'marcato'}, // Bb2
            { id: 'n-tb2', pulsoInicio: 2, duracion: 'blanca', esSilencio: false, midiConcierto: 53, articulacion: 'acento' }, // F3
          ],
          2: [
            { id: 'n-tb3', pulsoInicio: 0, duracion: 'blanca', esSilencio: false, midiConcierto: 51 }, // Eb3
            { id: 'n-tb4', pulsoInicio: 2, duracion: 'blanca', esSilencio: false, midiConcierto: 50 }, // D3
          ],
          3: [
            { id: 'n-tb5', pulsoInicio: 0, duracion: 'blanca', esSilencio: false, midiConcierto: 48 }, // C3
            { id: 'n-tb6', pulsoInicio: 2, duracion: 'blanca', esSilencio: false, midiConcierto: 53 }, // F3
          ],
          4: [
            { id: 'n-tb7', pulsoInicio: 0, duracion: 'redonda', esSilencio: false, midiConcierto: 46, dinamica: 'ff' },
          ],
          5: [
            { id: 'n-tb8', pulsoInicio: 0, duracion: 'redonda', esSilencio: false, midiConcierto: 51, dinamica: 'mp' },
          ],
          6: [
            { id: 'n-tb9', pulsoInicio: 0, duracion: 'redonda', esSilencio: false, midiConcierto: 46, dinamica: 'fff', articulacion:'calderon' },
          ],
        },
      },
      {
        id: 'st-snr-1',
        instrumentoId: 'cat-redoblante',
        nombreMostrar: 'Redoblante de Marcha (Snare)',
        abreviatura: 'Snr.',
        clave: 'percusion',
        semitonosTransposicion: 0,
        esPercusion: true,
        timbre: 'snare',
        midiProgram: 118,
        volumen: 90,
        mute: false,
        solo: false,
        notasPorCompas: {
          1: [
            { id: 'n-p1', pulsoInicio: 0, duracion: 'negra', esSilencio: false, midiConcierto: 60, dinamica: 'ff', articulacion: 'acento' },
            { id: 'n-p2', pulsoInicio: 1, duracion: 'corchea', esSilencio: false, midiConcierto: 60 },
            { id: 'n-p3', pulsoInicio: 1.5, duracion: 'corchea', esSilencio: false, midiConcierto: 60 },
            { id: 'n-p4', pulsoInicio: 2, duracion: 'negra', esSilencio: false, midiConcierto: 64, articulacion: 'marcato' },
            { id: 'n-p5', pulsoInicio: 3, duracion: 'negra', esSilencio: false, midiConcierto: 60 },
          ],
          2: [
            { id: 'n-p6', pulsoInicio: 0, duracion: 'negra', esSilencio: false, midiConcierto: 60 },
            { id: 'n-p7', pulsoInicio: 1, duracion: 'negra', esSilencio: false, midiConcierto: 60 },
            { id: 'n-p8', pulsoInicio: 2, duracion: 'corchea', esSilencio: false, midiConcierto: 60 },
            { id: 'n-p9', pulsoInicio: 2.5, duracion: 'corchea', esSilencio: false, midiConcierto: 60 },
            { id: 'n-p10', pulsoInicio: 3, duracion: 'negra', esSilencio: false, midiConcierto: 64, articulacion: 'acento' },
          ],
          3: [
            { id: 'n-p11', pulsoInicio: 0, duracion: 'negra', esSilencio: false, midiConcierto: 60 },
            { id: 'n-p12', pulsoInicio: 1, duracion: 'negra', esSilencio: true, midiConcierto: 60 },
            { id: 'n-p13', pulsoInicio: 2, duracion: 'negra', esSilencio: false, midiConcierto: 60 },
            { id: 'n-p14', pulsoInicio: 3, duracion: 'negra', esSilencio: false, midiConcierto: 64 },
          ],
          4: [
            { id: 'n-p15', pulsoInicio: 0, duracion: 'negra', esSilencio: false, midiConcierto: 64, dinamica: 'ff' },
            { id: 'n-p16', pulsoInicio: 1, duracion: 'negra', esSilencio: false, midiConcierto: 60 },
            { id: 'n-p17', pulsoInicio: 2, duracion: 'blanca', esSilencio: false, midiConcierto: 64, articulacion: 'marcato' },
          ],
          5: [
            { id: 'n-p18', pulsoInicio: 0, duracion: 'blanca', esSilencio: true, midiConcierto: 60 },
            { id: 'n-p19', pulsoInicio: 2, duracion: 'blanca', esSilencio: false, midiConcierto: 60, dinamica: 'mp' },
          ],
          6: [
            { id: 'n-p20', pulsoInicio: 0, duracion: 'redonda', esSilencio: false, midiConcierto: 64, dinamica: 'fff', articulacion:'calderon' },
          ],
        },
      },
    ],
  },
  {
    id: 'comp-02',
    bandaId: 'banda-1',
    titulo: 'Marcha Triunfal "Paso de Honor"',
    subtitulo: 'Arreglo para Desfile Cívico en Compás 2/4',
    compositor: 'Mtro. Alejandro Valdivia',
    arreglista: 'Mtro. Alejandro Valdivia',
    descripcion: 'Marcha militar estudiantil en compás 2/4 diseñada para desfile en avenida con Trompeta Si♭, Bombardino, Tuba y Batería.',
    observaciones: 'Mantener tempo estricto de marcha a 120 BPM.',
    genero: 'Marcha Militar / Cívica',
    dificultad: 'Grado 2 (Estudiantil)',
    carpeta: 'Desfiles Cívicos y Galas',
    fechaCreacion: '2026-11-01',
    actualizadoEn: '2026-11-26 16:30',
    autor: 'Mtro. Alejandro Valdivia',
    tonalidadConcierto: -1, // Fa Mayor (1 bemol)
    indicacionCompas: '2/4',
    bpm: 120,
    compases: [
      { numero: 1, barraInicio: 'simple', barraFin: 'simple', textoExpresion: 'Tempo di Marcia' },
      { numero: 2, barraFin: 'simple' },
      { numero: 3, barraFin: 'simple' },
      { numero: 4, barraFin: 'final' },
    ],
    pentagramas: [
      {
        id: 'st-m2-trp',
        instrumentoId: 'cat-trompeta-bb',
        nombreMostrar: 'Trompeta en Si♭',
        abreviatura: 'Trp.',
        clave: 'sol',
        semitonosTransposicion: 2,
        esPercusion: false,
        timbre: 'brass_high',
        midiProgram: 56,
        volumen: 95,
        mute: false,
        solo: false,
        notasPorCompas: {
          1: [
            { id: 'm2-1', pulsoInicio: 0, duracion: 'negra', esSilencio: false, midiConcierto: 65, dinamica: 'f' }, // F4
            { id: 'm2-2', pulsoInicio: 1, duracion: 'negra', esSilencio: false, midiConcierto: 69 }, // A4
          ],
          2: [
            { id: 'm2-3', pulsoInicio: 0, duracion: 'blanca', esSilencio: false, midiConcierto: 72, articulacion: 'acento' }, // C5
          ],
          3: [
            { id: 'm2-4', pulsoInicio: 0, duracion: 'corchea', esSilencio: false, midiConcierto: 74 },
            { id: 'm2-5', pulsoInicio: 0.5, duracion: 'corchea', esSilencio: false, midiConcierto: 72 },
            { id: 'm2-6', pulsoInicio: 1, duracion: 'negra', esSilencio: false, midiConcierto: 70 },
          ],
          4: [
            { id: 'm2-7', pulsoInicio: 0, duracion: 'blanca', esSilencio: false, midiConcierto: 77, dinamica: 'ff' },
          ],
        },
      },
      {
        id: 'st-m2-tuba',
        instrumentoId: 'cat-tuba',
        nombreMostrar: 'Tuba / Sousafón',
        abreviatura: 'Tba.',
        clave: 'fa',
        semitonosTransposicion: 0,
        esPercusion: false,
        timbre: 'brass_low',
        midiProgram: 58,
        volumen: 95,
        mute: false,
        solo: false,
        notasPorCompas: {
          1: [
            { id: 'm2-t1', pulsoInicio: 0, duracion: 'negra', esSilencio: false, midiConcierto: 41, dinamica: 'f' }, // F2
            { id: 'm2-t2', pulsoInicio: 1, duracion: 'negra', esSilencio: false, midiConcierto: 48 }, // C3
          ],
          2: [
            { id: 'm2-t3', pulsoInicio: 0, duracion: 'negra', esSilencio: false, midiConcierto: 41 },
            { id: 'm2-t4', pulsoInicio: 1, duracion: 'negra', esSilencio: false, midiConcierto: 48 },
          ],
          3: [
            { id: 'm2-t5', pulsoInicio: 0, duracion: 'negra', esSilencio: false, midiConcierto: 46 }, // Bb2
            { id: 'm2-t6', pulsoInicio: 1, duracion: 'negra', esSilencio: false, midiConcierto: 48 },
          ],
          4: [
            { id: 'm2-t7', pulsoInicio: 0, duracion: 'blanca', esSilencio: false, midiConcierto: 41, dinamica: 'ff' },
          ],
        },
      },
    ],
  },
];
