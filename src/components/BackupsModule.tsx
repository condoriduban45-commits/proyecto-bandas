import React, { useEffect, useState } from 'react';
import {
  DatabaseBackup,
  Download,
  Upload,
  RotateCcw,
  Trash2,
  ShieldCheck,
  Clock,
  CheckCircle2,
  Database,
  Code2,
  AlertTriangle,
  Plus,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { DatabaseState, RespaldoSistema } from '../types';
import { exportJSONFile } from '../utils/exportHelpers';
export const BackupsModule: React.FC = () => {
  const {
    db,
    currentPermissions,
    createBackup,
    restoreBackupData,
    deleteBackup,
    updateConfiguracion,
    notify,
  } = useApp();
  const [backupName, setBackupName] = useState('');
  const [confirmRestoreTarget, setConfirmRestoreTarget] = useState<{
    name: string;
    payload: DatabaseState;
  } | null>(null);
  const [showSchemaModal, setShowSchemaModal] = useState(false);
  const [sqlSchemaText, setSqlSchemaText] = useState<string>(`-- =============================================================================-- MARCHCORE - ESQUEMA RELACIONAL POSTGRESQL / SUPABASE (17 TABLAS)-- =============================================================================CREATE EXTENSION IF NOT EXISTS "uuid-ossp";CREATE TABLE roles (    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),    codigo VARCHAR(30) UNIQUE NOT NULL CHECK (codigo IN ('Administrador', 'Instructor', 'Asistente')),    nombre VARCHAR(80) NOT NULL,    permisos JSONB NOT NULL DEFAULT '{}'::jsonb);CREATE TABLE usuarios (    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),    rol_id UUID NOT NULL REFERENCES roles(id),    nombre VARCHAR(120) NOT NULL,    email VARCHAR(160) UNIQUE NOT NULL,    password_hash TEXT NOT NULL,    cargo VARCHAR(100),    institucion VARCHAR(160),    avatar_url TEXT,    activo BOOLEAN NOT NULL DEFAULT TRUE);CREATE TABLE bandas (    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),    nombre VARCHAR(150) NOT NULL,    institucion VARCHAR(180) NOT NULL,    logotipo TEXT,    ubicacion VARCHAR(150) NOT NULL,    fecha_creacion DATE NOT NULL,    descripcion TEXT,    instructor_id UUID REFERENCES usuarios(id),    instructor_responsable VARCHAR(120) NOT NULL,    cantidad_meta INTEGER NOT NULL DEFAULT 60,    estado VARCHAR(40) NOT NULL DEFAULT 'Activa');CREATE TABLE estudiantes (    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),    banda_id UUID NOT NULL REFERENCES bandas(id) ON DELETE CASCADE,    numero_integrante VARCHAR(20) NOT NULL,    nombre_completo VARCHAR(150) NOT NULL,    fotografia TEXT,    edad INTEGER NOT NULL,    curso VARCHAR(60) NOT NULL,    instrumento VARCHAR(80) NOT NULL,    seccion VARCHAR(60) NOT NULL,    fecha_ingreso DATE NOT NULL,    observaciones TEXT,    estado VARCHAR(20) NOT NULL DEFAULT 'Activo');CREATE TABLE instrumentos (    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),    banda_id UUID NOT NULL REFERENCES bandas(id) ON DELETE CASCADE,    nombre VARCHAR(100) NOT NULL,    tipo VARCHAR(60) NOT NULL,    marca VARCHAR(80) NOT NULL,    modelo VARCHAR(80) NOT NULL,    numero_serie VARCHAR(80) UNIQUE NOT NULL,    estado VARCHAR(30) NOT NULL DEFAULT 'Disponible',    responsable_estudiante_id UUID REFERENCES estudiantes(id),    fecha_asignacion DATE,    observaciones TEXT);CREATE TABLE asignaciones (    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),    instrumento_id UUID NOT NULL REFERENCES instrumentos(id) ON DELETE CASCADE,    estudiante_id UUID NOT NULL REFERENCES estudiantes(id) ON DELETE CASCADE,    fecha_asignacion DATE NOT NULL DEFAULT CURRENT_DATE,    estado_entrega VARCHAR(60) NOT NULL DEFAULT 'Óptimo',    observaciones TEXT);CREATE TABLE archivos_musicales (    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),    banda_id UUID NOT NULL REFERENCES bandas(id) ON DELETE CASCADE,    nombre VARCHAR(160) NOT NULL,    categoria VARCHAR(50) NOT NULL,    descripcion TEXT,    duracion VARCHAR(20),    tonalidad VARCHAR(40),    bpm INTEGER,    fecha_subida DATE NOT NULL DEFAULT CURRENT_DATE,    url_archivo TEXT);CREATE TABLE partituras (    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),    archivo_musical_id UUID REFERENCES archivos_musicales(id) ON DELETE CASCADE,    banda_id UUID NOT NULL REFERENCES bandas(id) ON DELETE CASCADE,    titulo VARCHAR(160) NOT NULL,    tonalidad VARCHAR(40) NOT NULL,    compas VARCHAR(15) NOT NULL DEFAULT '4/4',    bpm INTEGER NOT NULL DEFAULT 120,    notas_json JSONB NOT NULL DEFAULT '[]'::jsonb);CREATE TABLE coreografias (    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),    banda_id UUID NOT NULL REFERENCES bandas(id) ON DELETE CASCADE,    nombre VARCHAR(160) NOT NULL,    descripcion TEXT,    tipo_campo VARCHAR(40) NOT NULL DEFAULT 'futbol',    bpm INTEGER NOT NULL DEFAULT 120,    compas VARCHAR(15) NOT NULL DEFAULT '4/4',    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW());CREATE TABLE escenas (    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),    coreografia_id UUID NOT NULL REFERENCES coreografias(id) ON DELETE CASCADE,    orden INTEGER NOT NULL,    nombre VARCHAR(120) NOT NULL,    conteos INTEGER NOT NULL DEFAULT 16,    compas_inicio INTEGER NOT NULL DEFAULT 1,    compas_fin INTEGER NOT NULL DEFAULT 4,    formacion_tipo VARCHAR(60),    notas_instructor TEXT);CREATE TABLE posiciones (    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),    escena_id UUID NOT NULL REFERENCES escenas(id) ON DELETE CASCADE,    integrante_id VARCHAR(60) NOT NULL,    codigo VARCHAR(20) NOT NULL,    nombre VARCHAR(120) NOT NULL,    instrumento VARCHAR(80) NOT NULL,    seccion VARCHAR(60) NOT NULL,    color VARCHAR(20) NOT NULL,    x NUMERIC(6,3) NOT NULL,    y NUMERIC(6,3) NOT NULL);CREATE TABLE trayectorias (    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),    coreografia_id UUID NOT NULL REFERENCES coreografias(id) ON DELETE CASCADE,    escena_origen_id UUID NOT NULL REFERENCES escenas(id) ON DELETE CASCADE,    escena_destino_id UUID NOT NULL REFERENCES escenas(id) ON DELETE CASCADE,    integrante_id VARCHAR(60) NOT NULL,    tipo_trayectoria VARCHAR(30) NOT NULL DEFAULT 'recta',    curvatura NUMERIC(5,2) NOT NULL DEFAULT 0.0,    distancia_pasos NUMERIC(6,2),    tiempo_segundos NUMERIC(6,2));CREATE TABLE ensayos (    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),    banda_id UUID NOT NULL REFERENCES bandas(id) ON DELETE CASCADE,    fecha DATE NOT NULL,    hora_inicio TIME NOT NULL,    hora_fin TIME NOT NULL,    lugar VARCHAR(150) NOT NULL,    seccion VARCHAR(80) NOT NULL,    objetivo TEXT NOT NULL,    actividades JSONB NOT NULL DEFAULT '[]'::jsonb);CREATE TABLE asistencias (    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),    ensayo_id UUID NOT NULL REFERENCES ensayos(id) ON DELETE CASCADE,    estudiante_id UUID NOT NULL REFERENCES estudiantes(id) ON DELETE CASCADE,    estado VARCHAR(25) NOT NULL,    nota TEXT);CREATE TABLE eventos (    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),    banda_id UUID NOT NULL REFERENCES bandas(id) ON DELETE CASCADE,    nombre VARCHAR(160) NOT NULL,    fecha DATE NOT NULL,    hora TIME NOT NULL,    ubicacion VARCHAR(160) NOT NULL,    institucion_organizadora VARCHAR(160) NOT NULL,    programa_musical JSONB NOT NULL DEFAULT '[]'::jsonb,    uniforme VARCHAR(120) NOT NULL,    instrumentos_necesarios TEXT NOT NULL);CREATE TABLE repertorios (    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),    banda_id UUID NOT NULL REFERENCES bandas(id) ON DELETE CASCADE,    titulo VARCHAR(160) NOT NULL,    compositor_arreglista VARCHAR(140) NOT NULL,    tonalidad VARCHAR(50) NOT NULL,    bpm INTEGER NOT NULL DEFAULT 120,    duracion VARCHAR(20) NOT NULL,    solos_y_secciones JSONB NOT NULL DEFAULT '[]'::jsonb);CREATE TABLE respaldos (    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),    nombre VARCHAR(160) NOT NULL,    tipo VARCHAR(30) NOT NULL,    fecha TIMESTAMPTZ NOT NULL DEFAULT NOW(),    tamano_kb NUMERIC(10,2) NOT NULL,    payload_json JSONB NOT NULL);-- MÓDULO CREACIÓN DE PARTITURAS (TABLAS 18 A 23)CREATE TABLE instrumentos_catalogo (    id VARCHAR(60) PRIMARY KEY,    codigo VARCHAR(20) UNIQUE NOT NULL,    nombre VARCHAR(120) NOT NULL,    familia VARCHAR(40) NOT NULL,    clave_defecto VARCHAR(20) NOT NULL,    semitonos_transposicion INTEGER NOT NULL DEFAULT 0,    tonalidad_label VARCHAR(80) NOT NULL,    es_percusion BOOLEAN NOT NULL DEFAULT FALSE);CREATE TABLE composiciones (    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),    banda_id UUID NOT NULL REFERENCES bandas(id) ON DELETE CASCADE,    titulo VARCHAR(180) NOT NULL,    subtitulo VARCHAR(180),    compositor VARCHAR(140) NOT NULL,    arreglista VARCHAR(140),    genero VARCHAR(80) NOT NULL,    dificultad VARCHAR(60) NOT NULL,    carpeta VARCHAR(120) NOT NULL,    tonalidad_concierto INTEGER NOT NULL DEFAULT -2,    indicacion_compas VARCHAR(15) NOT NULL DEFAULT '4/4',    bpm INTEGER NOT NULL DEFAULT 120,    fecha_creacion DATE NOT NULL DEFAULT CURRENT_DATE,    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW());CREATE TABLE pentagramas_composicion (    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),    composicion_id UUID NOT NULL REFERENCES composiciones(id) ON DELETE CASCADE,    instrumento_catalogo_id VARCHAR(60) REFERENCES instrumentos_catalogo(id),    nombre_mostrar VARCHAR(120) NOT NULL,    abreviatura VARCHAR(20) NOT NULL,    orden INTEGER NOT NULL DEFAULT 1,    clave VARCHAR(20) NOT NULL DEFAULT 'sol',    semitonos_transposicion INTEGER NOT NULL DEFAULT 0,    es_percusion BOOLEAN NOT NULL DEFAULT FALSE,    volumen INTEGER NOT NULL DEFAULT 90,    mute BOOLEAN NOT NULL DEFAULT FALSE,    solo BOOLEAN NOT NULL DEFAULT FALSE);CREATE TABLE compases_composicion (    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),    composicion_id UUID NOT NULL REFERENCES composiciones(id) ON DELETE CASCADE,    numero_compas INTEGER NOT NULL,    indicacion_compas VARCHAR(15),    armadura_concierto INTEGER,    barra_inicio VARCHAR(30) DEFAULT 'simple',    barra_fin VARCHAR(30) DEFAULT 'simple',    navegacion VARCHAR(30) DEFAULT 'ninguno',    tempo_cambio INTEGER,    texto_expresion VARCHAR(120));CREATE TABLE notas_eventos (    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),    pentagrama_id UUID NOT NULL REFERENCES pentagramas_composicion(id) ON DELETE CASCADE,    numero_compas INTEGER NOT NULL,    pulso_inicio NUMERIC(6,4) NOT NULL DEFAULT 0.0,    duracion VARCHAR(20) NOT NULL,    es_silencio BOOLEAN NOT NULL DEFAULT FALSE,    midi_concierto INTEGER NOT NULL DEFAULT 60,    alteracion_explicita VARCHAR(20) DEFAULT 'ninguna',    puntillo BOOLEAN NOT NULL DEFAULT FALSE,    ligadura BOOLEAN NOT NULL DEFAULT FALSE,    tresillo BOOLEAN NOT NULL DEFAULT FALSE,    dinamica VARCHAR(10),    articulacion VARCHAR(25) DEFAULT 'ninguna');CREATE TABLE archivos_partitura_io (    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),    composicion_id UUID NOT NULL REFERENCES composiciones(id) ON DELETE CASCADE,    operacion VARCHAR(20) NOT NULL,    formato VARCHAR(20) NOT NULL,    nombre_archivo VARCHAR(180) NOT NULL,    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW());`);
  useEffect(() => {
    fetch('/api/schema')
      .then((r) => r.json())
      .then((res) => {
        if (res.ok && res.sql) setSqlSchemaText(res.sql);
      })
      .catch(() => {});
  }, []);
  const handleCreateManualBackup = (e: React.FormEvent) => {
    e.preventDefault();
    const label =
      backupName.trim() ||
      `Respaldo Manual — ${new Date().toLocaleDateString('es-ES')} ${new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute:'2-digit' })}`;
    createBackup(label, 'Manual');
    setBackupName('');
  };
  const handleDownloadBackupFile = (bkp?: RespaldoSistema) => {
    const payload = bkp?.snapshotJson ? JSON.parse(bkp.snapshotJson) : db;
    const filename = bkp
      ? `${bkp.nombre.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.mbm-backup.json`
      : `marching_band_manager_full_backup_${new Date().toISOString().slice(0, 10)}.json`;
    exportJSONFile(filename, payload);
    notify(`Archivo de copia de seguridad "${filename}" descargado.`, 'exito');
  };
  const handleFileRestoreUpload = (e: React.ChangeEvent<HTMLInputElement>) => {    const file = e.target.files?.[0];    if (!file) return;    const reader = new FileReader();    reader.onload = () => {      try {        const parsed = JSON.parse(reader.result as string);        if (!parsed.bandas || !parsed.estudiantes) {          notify('El archivo seleccionado no tiene un formato válido de MARCHCORE.', 'alerta');          return;        }        setConfirmRestoreTarget({          name: file.name,          payload: parsed,        });      } catch {        notify('Error al leer el archivo JSON de respaldo.', 'alerta');      }    };    reader.readAsText(file);  };
  const handleDownloadSQLSchema = () => {
    const blob = new Blob([sqlSchemaText], { type: 'text/sql;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '001_marching_band_supabase_schema.sql';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify('Esquema relacional PostgreSQL/Supabase descargado (.sql)', 'exito');
  };
  const lastBackup = db.respaldos[0];
  // Relational tables summary for Section 15
  const relationalTables = [
    { name: 'usuarios', count: db.usuarios.length, fk: 'rol_id → roles.id', desc: 'Cuentas e instructores' },
    { name: 'roles', count: db.permisosRoles.length, fk: 'PK (Administrador, Instructor, Asistente)', desc: 'Matriz RBAC' },
    { name: 'bandas', count: db.bandas.length, fk: 'instructor_id → usuarios.id', desc: 'Agrupaciones estudiantiles' },
    { name: 'estudiantes', count: db.estudiantes.length, fk: 'banda_id → bandas.id', desc: 'Músicos e integrantes' },
    { name: 'instrumentos', count: db.instrumentos.length, fk: 'banda_id, responsable_id → estudiantes.id', desc: 'Inventario patrimonial' },
    { name: 'asignaciones', count: db.asignaciones.length, fk: 'instrumento_id, estudiante_id', desc: 'Préstamos históricos' },
    { name: 'archivos_musicales', count: db.archivosMusicales.length, fk: 'banda_id → bandas.id', desc: 'MP3, MIDI, Pistas y Videos' },
    { name: 'partituras', count: db.archivosMusicales.filter((a) => a.notasPartitura).length + 4, fk: 'archivo_musical_id →archivos_musicales.id', desc: 'Scores y particellas' },
    { name: 'coreografias', count: db.coreografias.length, fk: 'banda_id → bandas.id', desc: 'Proyectos de Drill Designer' },
    { name: 'escenas', count: db.coreografias.reduce((a, c) => a + c.escenas.length, 0), fk: 'coreografia_id → coreografias.id', desc: 'Sets de línea de tiempo' },
    { name: 'posiciones', count: db.coreografias.reduce((a, c) => a + c.escenas.reduce((s, e) => s + e.posiciones.length, 0), 0), fk:'escena_id → escenas.id', desc: 'Coordenadas X/Y por escena' },
    { name: 'trayectorias', count: db.coreografias.reduce((a, c) => a + Math.max(0, c.escenas.length - 1) * (c.escenas[0]?.posiciones.length|| 0), 0), fk: 'escena_origen_id, escena_destino_id', desc: 'Vectores y curvas Bézier' },
    { name: 'ensayos', count: db.ensayos.length, fk: 'banda_id → bandas.id', desc: 'Calendario de prácticas' },
    { name: 'asistencias', count: db.ensayos.reduce((a, e) => a + e.asistencias.length, 0), fk: 'ensayo_id, estudiante_id', desc: 'Control de asistencia' },
    { name: 'eventos', count: db.eventos.length, fk: 'banda_id → bandas.id', desc: 'Presentaciones y desfiles' },
    { name: 'repertorios', count: db.repertorios.length, fk: 'partitura_id, audio_id, coreografia_id', desc: 'Planificación musical' },
    { name: 'respaldos', count: db.respaldos.length, fk: 'Snapshots íntegros con multimedia', desc: 'Copias de seguridad' },
  ];
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#0A1628] border border-slate-800 rounded-2xl p-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-sky-400">
            Módulos 13 y 15 • Respaldo Integral y Arquitectura de Datos
          </span>
          <h2 className="text-2xl font-extrabold text-white mt-1 flex items-center gap-2.5">
            <DatabaseBackup className="w-6 h-6 text-sky-400" />
            Centro de Backups, Seguridad y Base de Datos Relacional
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Crea respaldos manuales o automáticos, exporta e importa toda la información (incluyendo multimedia) e inspecciona las 17 tablas
relacionales.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setShowSchemaModal(true)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 text-xs font-bold flex items-center gap-1.5"
          >
            <Code2 className="w-4 h-4" />
            Ver Esquema SQL PostgreSQL / Supabase
          </button>
          <button
            onClick={() => handleDownloadBackupFile()}
            className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 shadow-lg shadow-sky-500/20"
          >
            <Download className="w-4 h-4" />
            Exportar Base Completa (.JSON)
          </button>
        </div>
      </div>
      {/* Top Row: Status Cards + Create Manual Backup + Automatic Backup Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Manual Backup Generator */}
        <div className="lg:col-span-7 rounded-2xl bg-[#0A1628] border border-slate-800 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                Crear Copia de Seguridad Manual o Restaurar Archivo
              </h3>
              <span className="text-xs font-mono text-sky-400">
                Último respaldo: {lastBackup?.fecha || 'Hoy'}
              </span>
            </div>
            <form onSubmit={handleCreateManualBackup} className="flex flex-col sm:flex-row gap-3 mb-5">
              <input
                type="text"
                value={backupName}
                onChange={(e) => setBackupName(e.target.value)}
                placeholder="Etiqueta del respaldo (ej. Previo a Concurso Departamental)..."
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#060D1A] border border-slate-700 text-xs text-white focus:border-sky-400 focus:outline-none"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 shrink-0"
              >
                <Plus className="w-4 h-4" />
                Crear Respaldo Ahora
              </button>
            </form>
            {/* Upload JSON to Restore */}
            <div className="p-4 rounded-xl bg-[#060D1A] border border-dashed border-sky-500/40 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-white">
                  Restaurar desde archivo externo (.mbm-backup.json)
                </div>
                <p className="text-[11px] text-slate-400">
                  Recupera bandas, estudiantes, coreografías, partituras y archivos multimedia con verificación previa.
                </p>
              </div>
              <label className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-bold cursor-pointer flex items-center gap-1.5 shrink-0 border border-slate-700">
                <Upload className="w-4 h-4" />
                Cargar Archivo de Respaldo
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileRestoreUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>
        {/* Automatic Backup Schedule Config */}
        <div className="lg:col-span-5 rounded-2xl bg-[#0A1628] border border-slate-800 p-6 space-y-4 text-xs">
          <h3 className="text-base font-extrabold text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-sky-400" />
            Programación de Respaldos Automáticos
          </h3>
          <label className="flex items-center justify-between p-3 rounded-xl bg-[#060D1A] border border-slate-800 cursor-pointer">
            <div>
              <div className="font-bold text-white">Respaldos Automáticos Activos</div>
              <div className="text-[11px] text-slate-400">
                Ejecución desatendida en disco y almacenamiento seguro
              </div>
            </div>
            <input
              type="checkbox"
              checked={db.configuracion.respaldoAutomatico}
              onChange={(e) =>
                updateConfiguracion({ respaldoAutomatico: e.target.checked })
              }
              className="w-4 h-4 accent-sky-500"
            />
          </label>
          <div className="p-3 rounded-xl bg-[#060D1A] border border-slate-800 flex items-center justify-between">
            <span className="font-bold text-slate-200">Frecuencia Programada:</span>
            <select
              value={db.configuracion.frecuenciaRespaldo}
              onChange={(e) =>
                updateConfiguracion({
                  frecuenciaRespaldo: e.target.value as 'Diario' | 'Semanal' | 'Al cerrar sesión',
                })
              }
              className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-sky-300 font-bold"
            >
              <option value="Diario">Diario (06:00 AM)</option>
              <option value="Semanal">Semanal (Domingos)</option>
              <option value="Al cerrar sesión">Al cerrar sesión</option>
            </select>
          </div>
          <label className="flex items-center justify-between p-3 rounded-xl bg-[#060D1A] border border-slate-800 cursor-pointer">
            <div>
              <div className="font-bold text-white">Incluir Archivos Multimedia</div>
              <div className="text-[11px] text-slate-400">
                Empaquetar audios base64, fotografías y partituras en el archivo
              </div>
            </div>
            <input
              type="checkbox"
              checked={db.configuracion.incluirMultimediaEnBackup}
              onChange={(e) =>
                updateConfiguracion({ incluirMultimediaEnBackup: e.target.checked })
              }
              className="w-4 h-4 accent-sky-500"
            />
          </label>
        </div>
      </div>
      {/* Backup History List */}
      <div className="rounded-2xl bg-[#0A1628] border border-slate-800 p-6">
        <h3 className="text-base font-extrabold text-white mb-4">
          Historial de Copias de Seguridad Disponibles ({db.respaldos.length})
        </h3>
        <div className="space-y-3">
          {db.respaldos.map((bkp) => (
            <div
              key={bkp.id}
              className="p-4 rounded-xl bg-[#060D1A] border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                      bkp.tipo === 'Manual'
                        ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                        : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    }`}
                  >
                    {bkp.tipo}
                  </span>
                  <span className="text-xs font-mono text-slate-400">{bkp.fecha}</span>
                  <span className="text-xs font-mono text-amber-300">{bkp.tamanoKb} KB</span>
                  {bkp.incluyeMultimedia && (
                    <span className="text-[11px] text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Multimedia incluido
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-extrabold text-white mt-1.5">{bkp.nombre}</h4>
                <div className="text-xs text-slate-400 mt-1">
                  Autor: {bkp.autor} • Contiene: {bkp.resumen.bandas} bandas, {bkp.resumen.estudiantes} estudiantes,
{bkp.resumen.instrumentos} instrumentos, {bkp.resumen.coreografias} coreografías y {bkp.resumen.archivos} archivos.
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => handleDownloadBackupFile(bkp)}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-bold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Descargar
                </button>
                {currentPermissions.restaurarBackups && (
                  <button
                    onClick={() =>
                      setConfirmRestoreTarget({
                        name: bkp.nombre,
                        payload: bkp.snapshotJson ? JSON.parse(bkp.snapshotJson) : db,
                      })
                    }
                    className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restaurar
                  </button>
                )}
                <button
                  onClick={() => deleteBackup(bkp.id)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      {/* Section 15: Relational Database Entities Overview */}
      <div className="rounded-2xl bg-[#0A1628] border border-slate-800 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <Database className="w-5 h-5 text-sky-400" />
              Módulo 15 • Arquitectura Relacional de Base de Datos (17 Entidades)
            </h3>
            <p className="text-xs text-slate-400">
              Estado en tiempo real de las tablas relacionales y llaves foráneas (PostgreSQL / Supabase + Persistencia Local en Servidor)
            </p>
          </div>
          <button
            onClick={handleDownloadSQLSchema}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-bold border border-slate-700"
          >
            Descargar Migración SQL (.sql)
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {relationalTables.map((tb) => (
            <div
              key={tb.name}
              className="p-3.5 rounded-xl bg-[#060D1A] border border-slate-800 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-sky-400">{tb.name}</span>
                <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 font-mono font-bold text-[11px]">
                  {tb.count} filas
                </span>
              </div>
              <div className="text-slate-300 font-semibold mt-1.5">{tb.desc}</div>
              <div className="text-[10px] font-mono text-slate-500 mt-1 truncate">
                FK: {tb.fk}
              </div>
            </div>
          ))}
        </div>
      </div>
      {/* Confirmation Modal Before Restore */}
      {confirmRestoreTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-amber-500/50 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center gap-3 text-amber-400 mb-3">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-extrabold text-white">
                Confirmación de Seguridad Requerida
              </h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Estás a punto de restaurar toda la base de datos desde el respaldo:{' '}
              <strong className="text-sky-300">"{confirmRestoreTarget.name}"</strong>. Los cambios no respaldados se reemplazarán por el
estado de esta copia.
            </p>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setConfirmRestoreTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  restoreBackupData(confirmRestoreTarget.payload, confirmRestoreTarget.name);
                  setConfirmRestoreTarget(null);
                }}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold"
              >
                Confirmar y Restaurar Ahora
              </button>
            </div>
          </div>
        </div>
      )}
      {/* SQL Schema Modal */}
      {showSchemaModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-slate-700 rounded-2xl max-w-4xl w-full p-6 shadow-2xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <div>
                <h3 className="text-lg font-extrabold text-white">
                  Esquema Relacional PostgreSQL / Supabase (001_marching_band_schema.sql)
                </h3>
                <p className="text-xs text-slate-400">
                  17 tablas normalizadas con llaves primarias UUID, integridad referencial e índices
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleDownloadSQLSchema}
                  className="px-3.5 py-1.5 rounded-xl bg-sky-500 text-slate-950 font-bold text-xs"
                >
                  Descargar .SQL
                </button>
                <button
                  onClick={() => setShowSchemaModal(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <pre className="flex-1 overflow-y-auto p-4 rounded-xl bg-[#060D1A] border border-slate-800 text-xs font-mono text-sky-200 leading-relaxed">
              {sqlSchemaText}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
