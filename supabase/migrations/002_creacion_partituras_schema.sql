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
    titulo VARCHAR(180) NOT NULL,
    subtitulo VARCHAR(180),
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
    operacion VARCHAR(20) NOT NULL CHECK (operacion IN ('Importación', 'Exportación')),    formato VARCHAR(20) NOT NULL CHECK (formato IN ('PDF', 'MIDI', 'MusicXML', 'PNG', 'MARCHCORE')),
    nombre_archivo VARCHAR(180) NOT NULL,
    usuario_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_composiciones_banda ON composiciones(banda_id);
CREATE INDEX IF NOT EXISTS idx_pentagramas_comp ON pentagramas_composicion(composicion_id, orden);
CREATE INDEX IF NOT EXISTS idx_notas_pentagrama_compas ON notas_eventos(pentagrama_id, numero_compas);
