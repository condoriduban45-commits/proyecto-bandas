export type RoleType = 'Administrador' | 'Instructor' | 'Asistente';
export interface RolePermissionMatrix {
  rol: RoleType;
  descripcion: string;
  crearBandas: boolean;
  eliminarBandas: boolean;
  gestionarEstudiantes: boolean;
  gestionarInstrumentos: boolean;
  subirBiblioteca: boolean;
  editarCoreografias: boolean;
  planificarEnsayos: boolean;
  tomarAsistencia: boolean;
  gestionarEventos: boolean;
  exportarReportes: boolean;
  crearBackups: boolean;
  restaurarBackups: boolean;
  administrarUsuarios: boolean;
}
export interface User {
  id: string;
  nombre: string;
  nickname?: string;
  email: string;
  password?: string;
  rol: RoleType;
  cargo: string;
  institucion: string;
  telefono: string;
  avatar: string;
  biografia: string;
  activo: boolean;
  ultimoAcceso: string;
  creadoEn: string;
}
export type EstadoBanda = 'Activa' | 'En Preparación' | 'En Gira' | 'Inactiva';
export interface Banda {
  id: string;
  nombre: string;
  institucion: string;
  logotipo: string;
  ubicacion: string;
  fechaCreacion: string;
  descripcion: string;
  instructorResponsable: string;
  instructorId?: string;
  cantidadMeta: number;
  estado: EstadoBanda;
  colorDistintivo: string;
}
export type SeccionBanda =
  | 'Viento Metal'
  | 'Viento Madera'
  | 'Batería / Percusión'
  | 'Ensamble Pit'
  | 'Guardia de Honor'
  | 'Bastoneras / Dirección';
export interface Estudiante {
  id: string;
  bandaId: string;
  numeroIntegrante: string;
  nombreCompleto: string;
  fotografia: string;
  edad: number;
  curso: string;
  instrumento: string;
  seccion: SeccionBanda;
  fechaIngreso: string;
  observaciones: string;
  estado: 'Activo' | 'Inactivo';
}
export type EstadoInstrumento = 'Disponible' | 'Prestado' | 'En Mantenimiento' | 'Dañado';
export type TipoInstrumento =
  | 'Viento Metal'
  | 'Viento Madera'
  | 'Percusión de Marcha'
  | 'Percusión Sinfónica'
  | 'Guardia / Accesorios';
export interface Instrumento {
  id: string;
  bandaId: string;
  nombre: string;
  tipo: TipoInstrumento;
  marca: string;
  modelo: string;
  numeroSerie: string;
  estado: EstadoInstrumento;
  cantidad?: number;
  ubicacion?: string;
  fechaAdquisicion?: string;
  responsableId: string; // Estudiante ID o ''
  responsableNombre: string;
  fechaAsignacion: string;
  observaciones: string;
}
export interface AsignacionInstrumento {
  id: string;
  instrumentoId: string;
  instrumentoNombre: string;
  numeroSerie: string;
  estudianteId: string;
  estudianteNombre: string;
  fechaAsignacion: string;
  fechaDevolucion?: string;
  estadoPrestamo?: 'Activo' | 'Devuelto';
  estadoEntrega: string;
  estadoDevolucion?: string;
  observaciones: string;
}
export type CategoriaArchivoMusical =
  | 'MP3'
  | 'Audio de Referencia'
  | 'Pista Musical'
  | 'Partitura PDF'
  | 'Archivo MIDI'
  | 'Arreglo Musical'
  | 'Video de Referencia';
export interface NotaPartitura {
  compas: number;
  tiempo: number;
  nota: string; // e.g., 'Bb4', 'F5', 'D5', 'G4'
  duracion: 'redonda' | 'blanca' | 'negra' | 'corchea';
  dinamica?: string;
}
export interface ArchivoMusical {
  id: string;
  bandaId: string;
  nombre: string;
  categoria: CategoriaArchivoMusical;
  descripcion: string;
  duracion: string;
  tonalidad: string;
  bpm: number;
  compas: string;
  fechaSubida: string;
  instrumentoDestino?: string;
  arreglista?: string;
  synthPreset?: 'imperial_fanfare' | 'andean_march' | 'cadence_percussion' | 'lyrical_brass' | 'victory_finale';
  audioDataUrl?: string; // Para archivos reales subidos por el usuario
  pdfDataUrl?: string;
  notasPartitura?: NotaPartitura[];
}
export type TipoCampo = 'futbol' | 'cancha' | 'desfile' | 'personalizado';
export type TipoFormacion =
  | 'linea_horizontal'
  | 'linea_vertical'
  | 'diagonal'
  | 'circulo'
  | 'semicirculo'
  | 'cuadrado'
  | 'rectangulo'
  | 'flecha'
  | 'letra'
  | 'rombo'
  | 'estrella'
  | 'personalizada';
export type TipoTrayectoria = 'recta' | 'curva_horario' | 'curva_antihorario';
export interface PosicionIntegrante {
  integranteId: string;
  estudianteId?: string;
  numero: string; // ej. T1, S1, P1
  nombre: string;
  instrumento: string;
  seccion: SeccionBanda;
  color: string;
  x: number; // 0 a 100 (% del ancho del campo)
  y: number; // 0 a 100 (% del alto del campo)
  orientacion: number; // grados 0..360
  trayectoriaTipo?: TipoTrayectoria;
  curvatura?: number; // -30 a +30
}
export interface EscenaCoreografia {
  id: string;
  orden: number;
  nombre: string;
  conteos: number; // ej. 16 conteos
  compasInicio: number;
  compasFin: number;
  formacion: string;
  notas: string;
  posiciones: PosicionIntegrante[];
}
export interface Coreografia {
  id: string;
  bandaId: string;
  nombre: string;
  descripcion: string;
  tipoCampo: TipoCampo;
  anchoPersonalizado: number; // en metros o yardas
  altoPersonalizado: number;
  bpm: number;
  compas: string;
  repertorioId?: string;
  /** Composición musical vinculada (módulo Creación de Partituras) */
  composicionId?: string;
  musicaTitulo?: string;
  actualizadoEn: string;
  autor: string;
  escenas: EscenaCoreografia[];
}
export type EstadoAsistencia = 'Presente' | 'Ausente' | 'Retraso' | 'Justificado';
export interface ActividadEnsayo {
  id: string;
  hora: string;
  titulo: string;
  duracionMin: number;
  completada: boolean;
}
export interface RegistroAsistencia {
  estudianteId: string;
  estado: EstadoAsistencia;
  nota: string;
}
export interface Ensayo {
  id: string;
  bandaId: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  lugar: string;
  seccion: string; // 'Banda Completa' o una sección
  objetivo: string;
  actividades: ActividadEnsayo[];
  observaciones: string;
  asistencias: RegistroAsistencia[];
}
export interface EventoPresentacion {
  id: string;
  bandaId: string;
  nombre: string;
  fecha: string;
  hora: string;
  ubicacion: string;
  institucionOrganizadora: string;
  programaMusical: string[]; // IDs o nombres de repertorio
  ordenPresentacion: string;
  integrantesParticipantes: number;
  uniformesNecesarios: string;
  instrumentosNecesarios: string;
  estado: 'Confirmado' | 'En Planificación' | 'Completado';
  observaciones: string;
}
export interface SoloSeccionRepertorio {
  id: string;
  compases: string;
  seccionOInstrumento: string;
  solista: string;
  indicacion: string;
}
export interface RepertorioMusical {
  id: string;
  bandaId: string;
  titulo: string;
  compositor: string;
  tonalidad: string;
  bpm: number;
  compas: string;
  duracion: string;
  partituraId: string;
  audioId: string;
  coreografiaId: string;
  eventoAsignadoId: string;
  solosYSecciones: SoloSeccionRepertorio[];
  observaciones: string;
}
export interface RespaldoSistema {
  id: string;
  nombre: string;
  tipo: 'Manual' | 'Automático' | 'Pre-Restauración';
  fecha: string;
  autor: string;
  tamanoKb: number;
  incluyeMultimedia: boolean;
  resumen: {
    bandas: number;
    estudiantes: number;
    instrumentos: number;
    coreografias: number;
    ensayos: number;
    archivos: number;
  };
  snapshotJson?: string;
}
export interface ActividadBitacora {
  id: string;
  fecha: string;
  usuario: string;
  modulo: string;
  accion: string;
  tipo: 'info' | 'exito' | 'alerta';
}
export interface ConfiguracionSistema {
  unidadMedidaCampo: 'yardas' | 'metros';
  tamanoPasoEstandar: '8-a-5' | '6-a-5';
  bpmPredeterminado: number;
  respaldoAutomatico: boolean;
  frecuenciaRespaldo: 'Diario' | 'Semanal' | 'Al cerrar sesión';
  incluirMultimediaEnBackup: boolean;
  mostrarCoordenadasEnVivo: boolean;
  sonidoMetronomoSimulador: boolean;
  institucionPrincipal: string;
  cicloEscolar: string;
}
import { ComposicionMusical } from '../utils/musicTheoryEngine';
export interface DatabaseState {
  usuarios: User[];
  permisosRoles: RolePermissionMatrix[];
  bandas: Banda[];
  estudiantes: Estudiante[];
  instrumentos: Instrumento[];
  asignaciones: AsignacionInstrumento[];
  archivosMusicales: ArchivoMusical[];
  coreografias: Coreografia[];
  ensayos: Ensayo[];
  eventos: EventoPresentacion[];
  repertorios: RepertorioMusical[];
  respaldos: RespaldoSistema[];
  actividades: ActividadBitacora[];
  configuracion: ConfiguracionSistema;
  composiciones?: ComposicionMusical[];
}
export type ModuleKey =
  | 'dashboard'
  | 'perfil'
  | 'bandas'
  | 'estudiantes'
  | 'instrumentos'
  | 'biblioteca'
  | 'creacion_partituras'
  | 'coreografias'
  | 'ensayos'
  | 'eventos'
  | 'repertorio'
  | 'reportes'
  | 'backups'
  | 'configuracion';
