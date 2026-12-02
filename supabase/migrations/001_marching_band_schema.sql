-- =============================================================================
-- MARCHCORE - ESQUEMA RELACIONAL POSTGRESQL / SUPABASE
-- Versión: 2.4.0 | Motor: PostgreSQL 15+ con Row Level Security (RLS)
-- =============================================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
-- 1. TABLA DE ROLES
CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    codigo VARCHAR(30) UNIQUE NOT NULL CHECK (codigo IN ('Administrador', 'Instructor', 'Asistente')),
    nombre VARCHAR(80) NOT NULL,
    descripcion TEXT,
    permisos JSONB NOT NULL DEFAULT '{}'::jsonb,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- 2. TABLA DE USUARIOS
CREATE TABLE usuarios (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rol_id UUID NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    nombre VARCHAR(120) NOT NULL,
    email VARCHAR(160) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    cargo VARCHAR(100),
    institucion VARCHAR(160),
    telefono VARCHAR(40),
    avatar_url TEXT,
    biografia TEXT,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    ultimo_acceso TIMESTAMPTZ,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- 3. TABLA DE BANDAS
CREATE TABLE bandas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nombre VARCHAR(150) NOT NULL,
    institucion VARCHAR(180) NOT NULL,
    logotipo TEXT,
    ubicacion VARCHAR(150) NOT NULL,
    fecha_creacion DATE NOT NULL,
    descripcion TEXT,
    instructor_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
    instructor_responsable VARCHAR(120) NOT NULL,
    cantidad_meta INTEGER NOT NULL DEFAULT 60,
    estado VARCHAR(40) NOT NULL DEFAULT 'Activa' CHECK (estado IN ('Activa', 'En Preparación', 'En Gira', 'Inactiva')),
    color_distintivo VARCHAR(20) DEFAULT '#0EA5E9',
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- 4. TABLA DE ESTUDIANTES
CREATE TABLE estudiantes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    banda_id UUID NOT NULL REFERENCES bandas(id) ON DELETE CASCADE,
    numero_integrante VARCHAR(20) NOT NULL,
    nombre_completo VARCHAR(150) NOT NULL,
    fotografia TEXT,
    edad INTEGER NOT NULL CHECK (edad BETWEEN 6 AND 35),
    curso VARCHAR(60) NOT NULL,
    instrumento VARCHAR(80) NOT NULL,
    seccion VARCHAR(60) NOT NULL CHECK (seccion IN ('Viento Metal', 'Viento Madera', 'Batería / Percusión', 'Ensamble Pit', 'Guardia de
Honor', 'Bastoneras / Dirección')),
    fecha_ingreso DATE NOT NULL,
    observaciones TEXT,
    estado VARCHAR(20) NOT NULL DEFAULT 'Activo' CHECK (estado IN ('Activo', 'Inactivo')),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (banda_id, numero_integrante)
);
-- 5. TABLA DE INSTRUMENTOS
CREATE TABLE instrumentos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    banda_id UUID NOT NULL REFERENCES bandas(id) ON DELETE CASCADE,
    nombre VARCHAR(100) NOT NULL,
    tipo VARCHAR(60) NOT NULL CHECK (tipo IN ('Viento Metal', 'Viento Madera', 'Percusión de Marcha', 'Percusión Sinfónica', 'Guardia /
Accesorios')),
    marca VARCHAR(80) NOT NULL,
    modelo VARCHAR(80) NOT NULL,
    numero_serie VARCHAR(80) UNIQUE NOT NULL,
    estado VARCHAR(30) NOT NULL DEFAULT 'Disponible' CHECK (estado IN ('Disponible', 'Prestado', 'En Mantenimiento', 'Dañado')),
    responsable_estudiante_id UUID REFERENCES estudiantes(id) ON DELETE SET NULL,
    fecha_asignacion DATE,
    observaciones TEXT,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- 6. TABLA DE ASIGNACIONES HISTÓRICAS DE INSTRUMENTOS
CREATE TABLE asignaciones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    instrumento_id UUID NOT NULL REFERENCES instrumentos(id) ON DELETE CASCADE,
    estudiante_id UUID NOT NULL REFERENCES estudiantes(id) ON DELETE CASCADE,
    fecha_asignacion DATE NOT NULL DEFAULT CURRENT_DATE,
    fecha_devolucion DATE,
    estado_entrega VARCHAR(60) NOT NULL DEFAULT 'Óptimo',
    observaciones TEXT,    autorizado_por UUID REFERENCES usuarios(id) ON DELETE SET NULL
);
-- 7. TABLA DE ARCHIVOS MUSICALES (BIBLIOTECA MULTIMEDIA)
CREATE TABLE archivos_musicales (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    banda_id UUID NOT NULL REFERENCES bandas(id) ON DELETE CASCADE,
    nombre VARCHAR(160) NOT NULL,
    categoria VARCHAR(50) NOT NULL CHECK (categoria IN ('MP3', 'Audio de Referencia', 'Pista Musical', 'Partitura PDF', 'Archivo MIDI',
'Arreglo Musical', 'Video de Referencia')),
    descripcion TEXT,
    duracion VARCHAR(20),
    tonalidad VARCHAR(40),
    bpm INTEGER,
    fecha_subida DATE NOT NULL DEFAULT CURRENT_DATE,
    url_archivo TEXT,
    synth_preset VARCHAR(40),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- 8. TABLA DE PARTITURAS E INSTRUMENTACIÓN
CREATE TABLE partituras (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    archivo_musical_id UUID REFERENCES archivos_musicales(id) ON DELETE CASCADE,
    banda_id UUID NOT NULL REFERENCES bandas(id) ON DELETE CASCADE,
    titulo VARCHAR(160) NOT NULL,
    arreglista VARCHAR(120),
    instrumento_destino VARCHAR(80) NOT NULL DEFAULT 'Score General',
    tonalidad VARCHAR(40) NOT NULL DEFAULT 'Si bemol Mayor (Bb)',
    compas VARCHAR(15) NOT NULL DEFAULT '4/4',
    bpm INTEGER NOT NULL DEFAULT 120,
    paginas INTEGER NOT NULL DEFAULT 2,
    notas_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- 9. TABLA DE COREOGRAFÍAS (PROYECTOS DE DRILL)
CREATE TABLE coreografias (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    banda_id UUID NOT NULL REFERENCES bandas(id) ON DELETE CASCADE,
    nombre VARCHAR(160) NOT NULL,
    descripcion TEXT,
    tipo_campo VARCHAR(40) NOT NULL DEFAULT 'futbol' CHECK (tipo_campo IN ('futbol', 'cancha', 'desfile', 'personalizado')),
    ancho_campo NUMERIC(6,2) NOT NULL DEFAULT 100.00,
    alto_campo NUMERIC(6,2) NOT NULL DEFAULT 53.33,
    bpm INTEGER NOT NULL DEFAULT 120,
    compas VARCHAR(15) NOT NULL DEFAULT '4/4',
    repertorio_id UUID,
    autor_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- 10. TABLA DE ESCENAS (SETS / PÁGINAS DE LA LÍNEA DE TIEMPO)
CREATE TABLE escenas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    coreografia_id UUID NOT NULL REFERENCES coreografias(id) ON DELETE CASCADE,
    orden INTEGER NOT NULL,
    nombre VARCHAR(120) NOT NULL,
    conteos INTEGER NOT NULL DEFAULT 16 CHECK (conteos > 0),
    compas_inicio INTEGER NOT NULL DEFAULT 1,
    compas_fin INTEGER NOT NULL DEFAULT 4,
    formacion_tipo VARCHAR(60),
    notas_instructor TEXT,
    UNIQUE (coreografia_id, orden)
);
-- 11. TABLA DE POSICIONES POR ESCENA E INTEGRANTE
CREATE TABLE posiciones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    escena_id UUID NOT NULL REFERENCES escenas(id) ON DELETE CASCADE,
    integrante_id VARCHAR(60) NOT NULL,
    estudiante_id UUID REFERENCES estudiantes(id) ON DELETE SET NULL,
    codigo VARCHAR(20) NOT NULL,
    nombre VARCHAR(120) NOT NULL,
    instrumento VARCHAR(80) NOT NULL,
    seccion VARCHAR(60) NOT NULL,
    color VARCHAR(20) NOT NULL,
    x NUMERIC(6,3) NOT NULL CHECK (x BETWEEN 0 AND 100),
    y NUMERIC(6,3) NOT NULL CHECK (y BETWEEN 0 AND 100),
    orientacion_grados NUMERIC(5,1) DEFAULT 180.0
);
-- 12. TABLA DE TRAYECTORIAS Y CURVAS DE MOVIMIENTO
CREATE TABLE trayectorias (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    coreografia_id UUID NOT NULL REFERENCES coreografias(id) ON DELETE CASCADE,
    escena_origen_id UUID NOT NULL REFERENCES escenas(id) ON DELETE CASCADE,
    escena_destino_id UUID NOT NULL REFERENCES escenas(id) ON DELETE CASCADE,
    integrante_id VARCHAR(60) NOT NULL,
    tipo_trayectoria VARCHAR(30) NOT NULL DEFAULT 'recta' CHECK (tipo_trayectoria IN ('recta', 'curva_horario', 'curva_antihorario',
'paso_lateral')),
    curvatura NUMERIC(5,2) NOT NULL DEFAULT 0.0,
    distancia_pasos NUMERIC(6,2),
    tiempo_segundos NUMERIC(6,2),
    conteos_musicales INTEGER
);
-- 13. TABLA DE ENSAYOS
CREATE TABLE ensayos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    banda_id UUID NOT NULL REFERENCES bandas(id) ON DELETE CASCADE,
    fecha DATE NOT NULL,
    hora_inicio TIME NOT NULL,
    hora_fin TIME NOT NULL,    lugar VARCHAR(150) NOT NULL,
    seccion VARCHAR(80) NOT NULL DEFAULT 'Banda Completa',
    objetivo TEXT NOT NULL,
    actividades JSONB NOT NULL DEFAULT '[]'::jsonb,
    observaciones TEXT,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- 14. TABLA DE ASISTENCIAS A ENSAYOS
CREATE TABLE asistencias (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ensayo_id UUID NOT NULL REFERENCES ensayos(id) ON DELETE CASCADE,
    estudiante_id UUID NOT NULL REFERENCES estudiantes(id) ON DELETE CASCADE,
    estado VARCHAR(25) NOT NULL CHECK (estado IN ('Presente', 'Ausente', 'Retraso', 'Justificado')),
    nota TEXT,
    registrado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (ensayo_id, estudiante_id)
);
-- 15. TABLA DE PRESENTACIONES Y EVENTOS
CREATE TABLE eventos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    banda_id UUID NOT NULL REFERENCES bandas(id) ON DELETE CASCADE,
    nombre VARCHAR(160) NOT NULL,
    fecha DATE NOT NULL,
    hora TIME NOT NULL,
    ubicacion VARCHAR(160) NOT NULL,
    institucion_organizadora VARCHAR(160) NOT NULL,
    programa_musical JSONB NOT NULL DEFAULT '[]'::jsonb,
    orden_presentacion VARCHAR(80),
    integrantes_convocados INTEGER NOT NULL DEFAULT 50,
    uniforme VARCHAR(120) NOT NULL,
    instrumentos_necesarios TEXT NOT NULL,
    estado VARCHAR(40) NOT NULL DEFAULT 'Confirmado',
    observaciones TEXT,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- 16. TABLA DE REPERTORIOS MUSICALES
CREATE TABLE repertorios (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    banda_id UUID NOT NULL REFERENCES bandas(id) ON DELETE CASCADE,
    titulo VARCHAR(160) NOT NULL,
    compositor_arreglista VARCHAR(140) NOT NULL,
    tonalidad VARCHAR(50) NOT NULL,
    bpm INTEGER NOT NULL DEFAULT 120,
    compas VARCHAR(15) NOT NULL DEFAULT '4/4',
    duracion VARCHAR(20) NOT NULL,
    partitura_id UUID REFERENCES archivos_musicales(id) ON DELETE SET NULL,
    audio_id UUID REFERENCES archivos_musicales(id) ON DELETE SET NULL,
    coreografia_id UUID REFERENCES coreografias(id) ON DELETE SET NULL,
    evento_asignado_id UUID REFERENCES eventos(id) ON DELETE SET NULL,
    solos_y_secciones JSONB NOT NULL DEFAULT '[]'::jsonb,
    notas TEXT,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- 17. TABLA DE RESPALDOS Y COPIAS DE SEGURIDAD
CREATE TABLE respaldos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nombre VARCHAR(160) NOT NULL,
    tipo VARCHAR(30) NOT NULL CHECK (tipo IN ('Manual', 'Automático', 'Pre-Restauración')),
    fecha TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    autor VARCHAR(120) NOT NULL,
    tamano_kb NUMERIC(10,2) NOT NULL,
    incluye_multimedia BOOLEAN NOT NULL DEFAULT TRUE,
    resumen_entidades JSONB NOT NULL,
    payload_json JSONB NOT NULL
);
-- ÍNDICES PARA RENDIMIENTO EN CONSULTAS FRECUENTES
CREATE INDEX idx_estudiantes_banda ON estudiantes(banda_id);
CREATE INDEX idx_estudiantes_seccion ON estudiantes(seccion);
CREATE INDEX idx_instrumentos_banda_estado ON instrumentos(banda_id, estado);
CREATE INDEX idx_escenas_coreografia ON escenas(coreografia_id, orden);
CREATE INDEX idx_posiciones_escena ON posiciones(escena_id);
CREATE INDEX idx_asistencias_ensayo ON asistencias(ensayo_id);
CREATE INDEX idx_eventos_fecha ON eventos(fecha);
-- =============================================================================
-- MARCHCORE / MARCHCORE — EXTENSIÓN DE ESQUEMA SQL
-- MÓDULO: CREACIÓN DE PARTITURAS Y EDICIÓN DE NOTACIÓN MUSICAL
-- =============================================================================
-- 18. CATÁLOGO DE INSTRUMENTOS Y TRANSPOSICIONES DE BANDA
CREATE TABLE IF NOT EXISTS instrumentos_catalogo (
    id VARCHAR(60) PRIMARY KEY,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    nombre VARCHAR(120) NOT NULL,
    familia VARCHAR(40) NOT NULL CHECK (familia IN ('Viento Metal', 'Viento Madera', 'Percusión', 'Personalizado')),
    clave_defecto VARCHAR(20) NOT NULL CHECK (clave_defecto IN ('sol', 'fa', 'do', 'percusion')),
    semitonos_transposicion INTEGER NOT NULL DEFAULT 0,
    tonalidad_label VARCHAR(80) NOT NULL,
    registro_min_midi INTEGER NOT NULL DEFAULT 36,
    registro_max_midi INTEGER NOT NULL DEFAULT 84,
    timbre_synth VARCHAR(40) NOT NULL DEFAULT 'brass_high',
    midi_program INTEGER NOT NULL DEFAULT 56,
    es_percusion BOOLEAN NOT NULL DEFAULT FALSE
);
-- 19. TABLA DE COMPOSICIONES MUSICALES (PROYECTOS DE PARTITURA)
CREATE TABLE IF NOT EXISTS composiciones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    banda_id UUID NOT NULL REFERENCES bandas(id) ON DELETE CASCADE,
    titulo VARCHAR(180) NOT NULL,    subtitulo VARCHAR(180),
    compositor VARCHAR(140) NOT NULL,
    arreglista VARCHAR(140),
    descripcion TEXT,
    observaciones TEXT,
    genero VARCHAR(80) NOT NULL DEFAULT 'Fanfarria de Apertura',
    dificultad VARCHAR(60) NOT NULL DEFAULT 'Grado 3 (Intermedio)',
    carpeta VARCHAR(120) NOT NULL DEFAULT 'Repertorio General',
    tonalidad_concierto INTEGER NOT NULL DEFAULT -2, -- Círculo de quintas (-2 = Si♭ Mayor)
    indicacion_compas VARCHAR(15) NOT NULL DEFAULT '4/4',
    bpm INTEGER NOT NULL DEFAULT 120 CHECK (bpm BETWEEN 30 AND 260),
    autor_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
    fecha_creacion DATE NOT NULL DEFAULT CURRENT_DATE,
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- 20. TABLA DE PENTAGRAMAS E INSTRUMENTOS ASOCIADOS POR COMPOSICIÓN
CREATE TABLE IF NOT EXISTS pentagramas_composicion (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    composicion_id UUID NOT NULL REFERENCES composiciones(id) ON DELETE CASCADE,
    instrumento_catalogo_id VARCHAR(60) REFERENCES instrumentos_catalogo(id),
    nombre_mostrar VARCHAR(120) NOT NULL,
    abreviatura VARCHAR(20) NOT NULL,
    orden INTEGER NOT NULL DEFAULT 1,
    clave VARCHAR(20) NOT NULL DEFAULT 'sol' CHECK (clave IN ('sol', 'fa', 'do', 'percusion')),
    semitonos_transposicion INTEGER NOT NULL DEFAULT 0,
    es_percusion BOOLEAN NOT NULL DEFAULT FALSE,
    volumen INTEGER NOT NULL DEFAULT 90 CHECK (volumen BETWEEN 0 AND 100),
    mute BOOLEAN NOT NULL DEFAULT FALSE,
    solo BOOLEAN NOT NULL DEFAULT FALSE
);
-- 21. TABLA DE COMPASES Y ESTRUCTURA DE NAVEGACIÓN (CASILLAS, REPETICIONES, D.C./CODA)
CREATE TABLE IF NOT EXISTS compases_composicion (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    composicion_id UUID NOT NULL REFERENCES composiciones(id) ON DELETE CASCADE,
    numero_compas INTEGER NOT NULL,
    indicacion_compas VARCHAR(15),
    armadura_concierto INTEGER,
    barra_inicio VARCHAR(30) DEFAULT 'simple',
    barra_fin VARCHAR(30) DEFAULT 'simple',
    navegacion VARCHAR(30) DEFAULT 'ninguno',
    tempo_cambio INTEGER,
    texto_expresion VARCHAR(120),
    UNIQUE (composicion_id, numero_compas)
);
-- 22. TABLA DE NOTAS, SILENCIOS Y EVENTOS MUSICALES POR PENTAGRAMA Y COMPÁS
CREATE TABLE IF NOT EXISTS notas_eventos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pentagrama_id UUID NOT NULL REFERENCES pentagramas_composicion(id) ON DELETE CASCADE,
    numero_compas INTEGER NOT NULL,
    pulso_inicio NUMERIC(6,4) NOT NULL DEFAULT 0.0,
    duracion VARCHAR(20) NOT NULL CHECK (duracion IN ('redonda', 'blanca', 'negra', 'corchea', 'semicorchea', 'fusa', 'semifusa')),
    es_silencio BOOLEAN NOT NULL DEFAULT FALSE,
    midi_concierto INTEGER NOT NULL DEFAULT 60,
    alteracion_explicita VARCHAR(20) DEFAULT 'ninguna',
    puntillo BOOLEAN NOT NULL DEFAULT FALSE,
    ligadura BOOLEAN NOT NULL DEFAULT FALSE,
    tresillo BOOLEAN NOT NULL DEFAULT FALSE,
    dinamica VARCHAR(10),
    articulacion VARCHAR(25) DEFAULT 'ninguna',
    expresion VARCHAR(80)
);
-- 23. BITÁCORA DE ARCHIVOS IMPORTADOS Y EXPORTADOS (PDF, MIDI, MUSICXML, PNG)
CREATE TABLE IF NOT EXISTS archivos_partitura_io (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    composicion_id UUID NOT NULL REFERENCES composiciones(id) ON DELETE CASCADE,
    operacion VARCHAR(20) NOT NULL CHECK (operacion IN ('Importación', 'Exportación')),
    formato VARCHAR(20) NOT NULL CHECK (formato IN ('PDF', 'MIDI', 'MusicXML', 'PNG', 'MARCHCORE')),
    nombre_archivo VARCHAR(180) NOT NULL,
    usuario_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_composiciones_banda ON composiciones(banda_id);
CREATE INDEX IF NOT EXISTS idx_pentagramas_comp ON pentagramas_composicion(composicion_id, orden);
CREATE INDEX IF NOT EXISTS idx_notas_pentagrama_compas ON notas_eventos(pentagrama_id, numero_compas);
