-- CreateEnum
CREATE TYPE "RoleCode" AS ENUM ('Administrador', 'Instructor', 'Asistente');

-- CreateEnum
CREATE TYPE "BandStatus" AS ENUM ('Activa', 'EnPreparacion', 'EnGira', 'Inactiva');

-- CreateEnum
CREATE TYPE "StudentStatus" AS ENUM ('Activo', 'Inactivo');

-- CreateEnum
CREATE TYPE "InstrumentStatus" AS ENUM ('Disponible', 'Prestado', 'EnMantenimiento', 'Danado');

-- CreateEnum
CREATE TYPE "LoanStatus" AS ENUM ('Activo', 'Devuelto');

-- CreateEnum
CREATE TYPE "AttendanceStatus" AS ENUM ('Presente', 'Ausente', 'Retraso', 'Justificado');

-- CreateEnum
CREATE TYPE "EventStatus" AS ENUM ('Confirmado', 'EnPlanificacion', 'Completado');

-- CreateTable
CREATE TABLE "roles" (
    "id" UUID NOT NULL,
    "codigo" "RoleCode" NOT NULL,
    "nombre" VARCHAR(80) NOT NULL,
    "descripcion" TEXT,
    "permisos" JSONB NOT NULL DEFAULT '{}',
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuarios" (
    "id" UUID NOT NULL,
    "rol_id" UUID NOT NULL,
    "nombre" VARCHAR(120) NOT NULL,
    "email" VARCHAR(160) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "cargo" VARCHAR(100) NOT NULL DEFAULT '',
    "institucion" VARCHAR(160) NOT NULL DEFAULT '',
    "telefono" VARCHAR(40) NOT NULL DEFAULT '',
    "avatar_url" TEXT NOT NULL DEFAULT 'MB',
    "biografia" TEXT NOT NULL DEFAULT '',
    "especialidad" VARCHAR(120),
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "ultimo_acceso" TIMESTAMPTZ(6),
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bandas" (
    "id" UUID NOT NULL,
    "nombre" VARCHAR(150) NOT NULL,
    "institucion" VARCHAR(180) NOT NULL,
    "logotipo" TEXT NOT NULL DEFAULT '🎺',
    "ubicacion" VARCHAR(150) NOT NULL,
    "fecha_creacion" DATE NOT NULL,
    "descripcion" TEXT NOT NULL DEFAULT '',
    "instructor_id" UUID,
    "instructor_responsable" VARCHAR(120) NOT NULL,
    "cantidad_meta" INTEGER NOT NULL DEFAULT 60,
    "estado" "BandStatus" NOT NULL DEFAULT 'Activa',
    "color_distintivo" VARCHAR(20) NOT NULL DEFAULT '#38BDF8',
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "bandas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "secciones" (
    "id" UUID NOT NULL,
    "codigo" VARCHAR(40) NOT NULL,
    "nombre" VARCHAR(80) NOT NULL,
    "color_hex" VARCHAR(20) NOT NULL DEFAULT '#38BDF8',
    "orden" INTEGER NOT NULL DEFAULT 1,
    "descripcion" TEXT,

    CONSTRAINT "secciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "banda_instructores" (
    "id" UUID NOT NULL,
    "banda_id" UUID NOT NULL,
    "usuario_id" UUID NOT NULL,
    "seccion_id" UUID,
    "rol_banda" VARCHAR(80) NOT NULL DEFAULT 'Instructor de Sección',
    "asignado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "banda_instructores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "estudiantes" (
    "id" UUID NOT NULL,
    "banda_id" UUID NOT NULL,
    "seccion_id" UUID,
    "numero_integrante" VARCHAR(20) NOT NULL,
    "nombre_completo" VARCHAR(150) NOT NULL,
    "fotografia_url" TEXT NOT NULL DEFAULT '',
    "edad" INTEGER NOT NULL,
    "curso" VARCHAR(60) NOT NULL,
    "instrumento" VARCHAR(80) NOT NULL,
    "seccion" VARCHAR(60) NOT NULL,
    "fecha_ingreso" DATE NOT NULL,
    "observaciones" TEXT NOT NULL DEFAULT '',
    "estado" "StudentStatus" NOT NULL DEFAULT 'Activo',
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "estudiantes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "instrumentos" (
    "id" UUID NOT NULL,
    "banda_id" UUID NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "tipo" VARCHAR(60) NOT NULL,
    "marca" VARCHAR(80) NOT NULL,
    "modelo" VARCHAR(80) NOT NULL,
    "numero_serie" VARCHAR(80) NOT NULL,
    "estado" "InstrumentStatus" NOT NULL DEFAULT 'Disponible',
    "responsable_estudiante_id" UUID,
    "responsable_nombre" VARCHAR(150) NOT NULL DEFAULT 'En Almacén Central',
    "fecha_asignacion" DATE,
    "observaciones" TEXT NOT NULL DEFAULT '',
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "instrumentos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asignaciones" (
    "id" UUID NOT NULL,
    "instrumento_id" UUID NOT NULL,
    "estudiante_id" UUID NOT NULL,
    "fecha_asignacion" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_devolucion" DATE,
    "estado_prestamo" "LoanStatus" NOT NULL DEFAULT 'Activo',
    "estado_entrega" VARCHAR(60) NOT NULL DEFAULT 'Óptimo',
    "estado_devolucion" VARCHAR(60),
    "observaciones" TEXT NOT NULL DEFAULT '',
    "autorizado_por_id" UUID,
    "devuelto_a_id" UUID,
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "asignaciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ensayos" (
    "id" UUID NOT NULL,
    "banda_id" UUID NOT NULL,
    "fecha" DATE NOT NULL,
    "hora_inicio" VARCHAR(10) NOT NULL,
    "hora_fin" VARCHAR(10) NOT NULL,
    "lugar" VARCHAR(150) NOT NULL,
    "seccion" VARCHAR(80) NOT NULL DEFAULT 'Banda Completa',
    "objetivo" TEXT NOT NULL,
    "actividades" JSONB NOT NULL DEFAULT '[]',
    "observaciones" TEXT NOT NULL DEFAULT '',
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "ensayos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asistencias" (
    "id" UUID NOT NULL,
    "ensayo_id" UUID NOT NULL,
    "estudiante_id" UUID NOT NULL,
    "estado" "AttendanceStatus" NOT NULL,
    "nota" TEXT NOT NULL DEFAULT '',
    "registrado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "asistencias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "eventos" (
    "id" UUID NOT NULL,
    "banda_id" UUID NOT NULL,
    "nombre" VARCHAR(160) NOT NULL,
    "fecha" DATE NOT NULL,
    "hora" VARCHAR(10) NOT NULL,
    "ubicacion" VARCHAR(160) NOT NULL,
    "institucion_organizadora" VARCHAR(160) NOT NULL,
    "programa_musical" JSONB NOT NULL DEFAULT '[]',
    "orden_presentacion" VARCHAR(80) NOT NULL DEFAULT '',
    "integrantes_participantes" INTEGER NOT NULL DEFAULT 50,
    "uniformes_necesarios" VARCHAR(180) NOT NULL,
    "instrumentos_necesarios" TEXT NOT NULL,
    "estado" "EventStatus" NOT NULL DEFAULT 'Confirmado',
    "observaciones" TEXT NOT NULL DEFAULT '',
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "eventos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "archivos_media" (
    "id" UUID NOT NULL,
    "nombre_original" VARCHAR(200) NOT NULL,
    "nombre_archivo" VARCHAR(200) NOT NULL,
    "mime_type" VARCHAR(100) NOT NULL,
    "tamano_bytes" INTEGER NOT NULL,
    "categoria" VARCHAR(40) NOT NULL DEFAULT 'otro',
    "ruta_relativa" TEXT NOT NULL,
    "subido_por_id" UUID,
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "archivos_media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "archivos_musicales" (
    "id" UUID NOT NULL,
    "banda_id" UUID NOT NULL,
    "media_file_id" UUID,
    "nombre" VARCHAR(160) NOT NULL,
    "categoria" VARCHAR(50) NOT NULL,
    "descripcion" TEXT NOT NULL DEFAULT '',
    "duracion" VARCHAR(20) NOT NULL DEFAULT '02:30',
    "tonalidad" VARCHAR(50) NOT NULL DEFAULT '',
    "bpm" INTEGER NOT NULL DEFAULT 120,
    "compas" VARCHAR(15) NOT NULL DEFAULT '4/4',
    "fecha_subida" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "instrumento_destino" VARCHAR(80),
    "arreglista" VARCHAR(120),
    "synth_preset" VARCHAR(40),
    "audio_data_url" TEXT,
    "pdf_data_url" TEXT,
    "notas_partitura" JSONB,
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "archivos_musicales_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "instrumentos_catalogo" (
    "id" VARCHAR(60) NOT NULL,
    "codigo" VARCHAR(30) NOT NULL,
    "nombre" VARCHAR(140) NOT NULL,
    "familia" VARCHAR(50) NOT NULL,
    "clave_defecto" VARCHAR(20) NOT NULL,
    "semitonos_transposicion" INTEGER NOT NULL DEFAULT 0,
    "tonalidad_label" VARCHAR(80) NOT NULL,
    "registro_min_midi" INTEGER NOT NULL DEFAULT 36,
    "registro_max_midi" INTEGER NOT NULL DEFAULT 84,
    "registro_texto" VARCHAR(60) NOT NULL DEFAULT '',
    "timbre_synth" VARCHAR(40) NOT NULL DEFAULT 'brass_high',
    "midi_program" INTEGER NOT NULL DEFAULT 56,
    "es_percusion" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "instrumentos_catalogo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "composiciones" (
    "id" UUID NOT NULL,
    "banda_id" UUID NOT NULL,
    "titulo" VARCHAR(180) NOT NULL,
    "subtitulo" VARCHAR(180) NOT NULL DEFAULT '',
    "compositor" VARCHAR(140) NOT NULL,
    "arreglista" VARCHAR(140) NOT NULL DEFAULT '',
    "descripcion" TEXT NOT NULL DEFAULT '',
    "observaciones" TEXT NOT NULL DEFAULT '',
    "genero" VARCHAR(80) NOT NULL DEFAULT 'Fanfarria de Apertura',
    "dificultad" VARCHAR(60) NOT NULL DEFAULT 'Grado 3 (Intermedio)',
    "carpeta" VARCHAR(120) NOT NULL DEFAULT 'Repertorio General',
    "tonalidad_concierto" INTEGER NOT NULL DEFAULT -2,
    "indicacion_compas" VARCHAR(15) NOT NULL DEFAULT '4/4',
    "bpm" INTEGER NOT NULL DEFAULT 120,
    "anacrusa_pulsos" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "autor_nombre" VARCHAR(120) NOT NULL DEFAULT '',
    "autor_id" UUID,
    "fecha_creacion" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "composiciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pentagramas_composicion" (
    "id" UUID NOT NULL,
    "composicion_id" UUID NOT NULL,
    "instrumento_catalogo_id" VARCHAR(60),
    "nombre_mostrar" VARCHAR(120) NOT NULL,
    "abreviatura" VARCHAR(20) NOT NULL,
    "orden" INTEGER NOT NULL DEFAULT 1,
    "clave" VARCHAR(20) NOT NULL DEFAULT 'sol',
    "semitonos_transposicion" INTEGER NOT NULL DEFAULT 0,
    "es_percusion" BOOLEAN NOT NULL DEFAULT false,
    "timbre" VARCHAR(40) NOT NULL DEFAULT 'brass_high',
    "midi_program" INTEGER NOT NULL DEFAULT 56,
    "volumen" INTEGER NOT NULL DEFAULT 90,
    "mute" BOOLEAN NOT NULL DEFAULT false,
    "solo" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "pentagramas_composicion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "compases_composicion" (
    "id" UUID NOT NULL,
    "composicion_id" UUID NOT NULL,
    "numero_compas" INTEGER NOT NULL,
    "indicacion_compas" VARCHAR(15),
    "armadura_concierto" INTEGER,
    "barra_inicio" VARCHAR(30) NOT NULL DEFAULT 'simple',
    "barra_fin" VARCHAR(30) NOT NULL DEFAULT 'simple',
    "navegacion" VARCHAR(30) NOT NULL DEFAULT 'ninguno',
    "tempo_cambio" INTEGER,
    "texto_expresion" VARCHAR(120),

    CONSTRAINT "compases_composicion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notas_eventos" (
    "id" UUID NOT NULL,
    "pentagrama_id" UUID NOT NULL,
    "numero_compas" INTEGER NOT NULL,
    "pulso_inicio" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "duracion" VARCHAR(20) NOT NULL,
    "es_silencio" BOOLEAN NOT NULL DEFAULT false,
    "midi_concierto" INTEGER NOT NULL DEFAULT 60,
    "alteracion_explicita" VARCHAR(20) NOT NULL DEFAULT 'ninguna',
    "puntillo" BOOLEAN NOT NULL DEFAULT false,
    "ligadura" BOOLEAN NOT NULL DEFAULT false,
    "tresillo" BOOLEAN NOT NULL DEFAULT false,
    "dinamica" VARCHAR(10),
    "articulacion" VARCHAR(25) NOT NULL DEFAULT 'ninguna',
    "expresion" VARCHAR(80),

    CONSTRAINT "notas_eventos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "archivos_partitura_io" (
    "id" UUID NOT NULL,
    "composicion_id" UUID NOT NULL,
    "operacion" VARCHAR(20) NOT NULL,
    "formato" VARCHAR(20) NOT NULL,
    "nombre_archivo" VARCHAR(180) NOT NULL,
    "usuario_id" UUID,
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "archivos_partitura_io_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coreografias" (
    "id" UUID NOT NULL,
    "banda_id" UUID NOT NULL,
    "nombre" VARCHAR(160) NOT NULL,
    "descripcion" TEXT NOT NULL DEFAULT '',
    "tipo_campo" VARCHAR(40) NOT NULL DEFAULT 'futbol',
    "ancho_personalizado" DOUBLE PRECISION NOT NULL DEFAULT 100,
    "alto_personalizado" DOUBLE PRECISION NOT NULL DEFAULT 53.33,
    "bpm" INTEGER NOT NULL DEFAULT 120,
    "compas" VARCHAR(15) NOT NULL DEFAULT '4/4',
    "repertorio_id" UUID,
    "composicion_id" UUID,
    "musica_titulo" VARCHAR(180),
    "autor_nombre" VARCHAR(120) NOT NULL DEFAULT '',
    "autor_id" UUID,
    "actualizado_en" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "coreografias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "escenas" (
    "id" UUID NOT NULL,
    "coreografia_id" UUID NOT NULL,
    "orden" INTEGER NOT NULL,
    "nombre" VARCHAR(120) NOT NULL,
    "conteos" INTEGER NOT NULL DEFAULT 16,
    "compas_inicio" INTEGER NOT NULL DEFAULT 1,
    "compas_fin" INTEGER NOT NULL DEFAULT 4,
    "formacion" VARCHAR(60) NOT NULL DEFAULT 'personalizada',
    "notas" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "escenas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "posiciones" (
    "id" UUID NOT NULL,
    "escena_id" UUID NOT NULL,
    "integrante_id" VARCHAR(60) NOT NULL,
    "estudiante_id" UUID,
    "numero" VARCHAR(20) NOT NULL,
    "nombre" VARCHAR(120) NOT NULL,
    "instrumento" VARCHAR(80) NOT NULL,
    "seccion" VARCHAR(60) NOT NULL,
    "color" VARCHAR(20) NOT NULL,
    "x" DOUBLE PRECISION NOT NULL,
    "y" DOUBLE PRECISION NOT NULL,
    "orientacion" DOUBLE PRECISION NOT NULL DEFAULT 180,
    "trayectoria_tipo" VARCHAR(30) NOT NULL DEFAULT 'recta',
    "curvatura" DOUBLE PRECISION NOT NULL DEFAULT 0,

    CONSTRAINT "posiciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "repertorios" (
    "id" UUID NOT NULL,
    "banda_id" UUID NOT NULL,
    "titulo" VARCHAR(160) NOT NULL,
    "compositor" VARCHAR(140) NOT NULL,
    "tonalidad" VARCHAR(50) NOT NULL,
    "bpm" INTEGER NOT NULL DEFAULT 120,
    "compas" VARCHAR(15) NOT NULL DEFAULT '4/4',
    "duracion" VARCHAR(20) NOT NULL,
    "partitura_id" UUID,
    "audio_id" UUID,
    "coreografia_id" UUID,
    "evento_asignado_id" UUID,
    "solos_y_secciones" JSONB NOT NULL DEFAULT '[]',
    "observaciones" TEXT NOT NULL DEFAULT '',
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "repertorios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bitacora_actividades" (
    "id" UUID NOT NULL,
    "usuario_id" UUID,
    "usuario" VARCHAR(120) NOT NULL,
    "modulo" VARCHAR(80) NOT NULL,
    "accion" TEXT NOT NULL,
    "tipo" VARCHAR(20) NOT NULL DEFAULT 'info',
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bitacora_actividades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "configuracion_sistema" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "unidad_medida_campo" VARCHAR(20) NOT NULL DEFAULT 'yardas',
    "tamano_paso_estandar" VARCHAR(20) NOT NULL DEFAULT '8-a-5',
    "bpm_predeterminado" INTEGER NOT NULL DEFAULT 120,
    "respaldo_automatico" BOOLEAN NOT NULL DEFAULT true,
    "frecuencia_respaldo" VARCHAR(30) NOT NULL DEFAULT 'Diario',
    "incluir_multimedia_en_backup" BOOLEAN NOT NULL DEFAULT true,
    "mostrar_coordenadas_en_vivo" BOOLEAN NOT NULL DEFAULT true,
    "sonido_metronomo_simulador" BOOLEAN NOT NULL DEFAULT true,
    "institucion_principal" VARCHAR(180) NOT NULL DEFAULT 'Colegio Nacional San Andrés',
    "ciclo_escolar" VARCHAR(60) NOT NULL DEFAULT 'Gestión 2026',
    "actualizado_en" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "configuracion_sistema_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "respaldos" (
    "id" UUID NOT NULL,
    "nombre" VARCHAR(160) NOT NULL,
    "tipo" VARCHAR(30) NOT NULL DEFAULT 'Manual',
    "fecha" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "autor" VARCHAR(120) NOT NULL,
    "tamano_kb" DOUBLE PRECISION NOT NULL,
    "incluye_multimedia" BOOLEAN NOT NULL DEFAULT true,
    "resumen" JSONB NOT NULL DEFAULT '{}',
    "snapshot_json" JSONB NOT NULL,

    CONSTRAINT "respaldos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "roles_codigo_key" ON "roles"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE INDEX "usuarios_rol_id_idx" ON "usuarios"("rol_id");

-- CreateIndex
CREATE INDEX "usuarios_activo_idx" ON "usuarios"("activo");

-- CreateIndex
CREATE INDEX "bandas_instructor_id_idx" ON "bandas"("instructor_id");

-- CreateIndex
CREATE INDEX "bandas_estado_idx" ON "bandas"("estado");

-- CreateIndex
CREATE UNIQUE INDEX "secciones_codigo_key" ON "secciones"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "secciones_nombre_key" ON "secciones"("nombre");

-- CreateIndex
CREATE INDEX "banda_instructores_banda_id_idx" ON "banda_instructores"("banda_id");

-- CreateIndex
CREATE INDEX "banda_instructores_usuario_id_idx" ON "banda_instructores"("usuario_id");

-- CreateIndex
CREATE UNIQUE INDEX "banda_instructores_banda_id_usuario_id_seccion_id_key" ON "banda_instructores"("banda_id", "usuario_id", "seccion_id");

-- CreateIndex
CREATE INDEX "estudiantes_banda_id_idx" ON "estudiantes"("banda_id");

-- CreateIndex
CREATE INDEX "estudiantes_seccion_idx" ON "estudiantes"("seccion");

-- CreateIndex
CREATE INDEX "estudiantes_seccion_id_idx" ON "estudiantes"("seccion_id");

-- CreateIndex
CREATE UNIQUE INDEX "estudiantes_banda_id_numero_integrante_key" ON "estudiantes"("banda_id", "numero_integrante");

-- CreateIndex
CREATE UNIQUE INDEX "instrumentos_numero_serie_key" ON "instrumentos"("numero_serie");

-- CreateIndex
CREATE INDEX "instrumentos_banda_id_estado_idx" ON "instrumentos"("banda_id", "estado");

-- CreateIndex
CREATE INDEX "instrumentos_responsable_estudiante_id_idx" ON "instrumentos"("responsable_estudiante_id");

-- CreateIndex
CREATE INDEX "asignaciones_instrumento_id_estado_prestamo_idx" ON "asignaciones"("instrumento_id", "estado_prestamo");

-- CreateIndex
CREATE INDEX "asignaciones_estudiante_id_idx" ON "asignaciones"("estudiante_id");

-- CreateIndex
CREATE INDEX "ensayos_banda_id_fecha_idx" ON "ensayos"("banda_id", "fecha");

-- CreateIndex
CREATE INDEX "asistencias_ensayo_id_idx" ON "asistencias"("ensayo_id");

-- CreateIndex
CREATE INDEX "asistencias_estudiante_id_idx" ON "asistencias"("estudiante_id");

-- CreateIndex
CREATE UNIQUE INDEX "asistencias_ensayo_id_estudiante_id_key" ON "asistencias"("ensayo_id", "estudiante_id");

-- CreateIndex
CREATE INDEX "eventos_banda_id_fecha_idx" ON "eventos"("banda_id", "fecha");

-- CreateIndex
CREATE INDEX "archivos_media_categoria_idx" ON "archivos_media"("categoria");

-- CreateIndex
CREATE INDEX "archivos_musicales_banda_id_categoria_idx" ON "archivos_musicales"("banda_id", "categoria");

-- CreateIndex
CREATE UNIQUE INDEX "instrumentos_catalogo_codigo_key" ON "instrumentos_catalogo"("codigo");

-- CreateIndex
CREATE INDEX "composiciones_banda_id_idx" ON "composiciones"("banda_id");

-- CreateIndex
CREATE INDEX "pentagramas_composicion_composicion_id_orden_idx" ON "pentagramas_composicion"("composicion_id", "orden");

-- CreateIndex
CREATE UNIQUE INDEX "compases_composicion_composicion_id_numero_compas_key" ON "compases_composicion"("composicion_id", "numero_compas");

-- CreateIndex
CREATE INDEX "notas_eventos_pentagrama_id_numero_compas_idx" ON "notas_eventos"("pentagrama_id", "numero_compas");

-- CreateIndex
CREATE INDEX "archivos_partitura_io_composicion_id_idx" ON "archivos_partitura_io"("composicion_id");

-- CreateIndex
CREATE INDEX "coreografias_banda_id_idx" ON "coreografias"("banda_id");

-- CreateIndex
CREATE INDEX "coreografias_composicion_id_idx" ON "coreografias"("composicion_id");

-- CreateIndex
CREATE INDEX "escenas_coreografia_id_orden_idx" ON "escenas"("coreografia_id", "orden");

-- CreateIndex
CREATE UNIQUE INDEX "escenas_coreografia_id_orden_key" ON "escenas"("coreografia_id", "orden");

-- CreateIndex
CREATE INDEX "posiciones_escena_id_idx" ON "posiciones"("escena_id");

-- CreateIndex
CREATE INDEX "posiciones_estudiante_id_idx" ON "posiciones"("estudiante_id");

-- CreateIndex
CREATE INDEX "repertorios_banda_id_idx" ON "repertorios"("banda_id");

-- CreateIndex
CREATE INDEX "bitacora_actividades_creado_en_idx" ON "bitacora_actividades"("creado_en" DESC);

-- CreateIndex
CREATE INDEX "bitacora_actividades_modulo_idx" ON "bitacora_actividades"("modulo");

-- CreateIndex
CREATE INDEX "respaldos_fecha_idx" ON "respaldos"("fecha" DESC);

-- AddForeignKey
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_rol_id_fkey" FOREIGN KEY ("rol_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bandas" ADD CONSTRAINT "bandas_instructor_id_fkey" FOREIGN KEY ("instructor_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "banda_instructores" ADD CONSTRAINT "banda_instructores_banda_id_fkey" FOREIGN KEY ("banda_id") REFERENCES "bandas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "banda_instructores" ADD CONSTRAINT "banda_instructores_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "banda_instructores" ADD CONSTRAINT "banda_instructores_seccion_id_fkey" FOREIGN KEY ("seccion_id") REFERENCES "secciones"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estudiantes" ADD CONSTRAINT "estudiantes_banda_id_fkey" FOREIGN KEY ("banda_id") REFERENCES "bandas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estudiantes" ADD CONSTRAINT "estudiantes_seccion_id_fkey" FOREIGN KEY ("seccion_id") REFERENCES "secciones"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "instrumentos" ADD CONSTRAINT "instrumentos_banda_id_fkey" FOREIGN KEY ("banda_id") REFERENCES "bandas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "instrumentos" ADD CONSTRAINT "instrumentos_responsable_estudiante_id_fkey" FOREIGN KEY ("responsable_estudiante_id") REFERENCES "estudiantes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asignaciones" ADD CONSTRAINT "asignaciones_instrumento_id_fkey" FOREIGN KEY ("instrumento_id") REFERENCES "instrumentos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asignaciones" ADD CONSTRAINT "asignaciones_estudiante_id_fkey" FOREIGN KEY ("estudiante_id") REFERENCES "estudiantes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asignaciones" ADD CONSTRAINT "asignaciones_autorizado_por_id_fkey" FOREIGN KEY ("autorizado_por_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asignaciones" ADD CONSTRAINT "asignaciones_devuelto_a_id_fkey" FOREIGN KEY ("devuelto_a_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ensayos" ADD CONSTRAINT "ensayos_banda_id_fkey" FOREIGN KEY ("banda_id") REFERENCES "bandas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asistencias" ADD CONSTRAINT "asistencias_ensayo_id_fkey" FOREIGN KEY ("ensayo_id") REFERENCES "ensayos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asistencias" ADD CONSTRAINT "asistencias_estudiante_id_fkey" FOREIGN KEY ("estudiante_id") REFERENCES "estudiantes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "eventos" ADD CONSTRAINT "eventos_banda_id_fkey" FOREIGN KEY ("banda_id") REFERENCES "bandas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "archivos_media" ADD CONSTRAINT "archivos_media_subido_por_id_fkey" FOREIGN KEY ("subido_por_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "archivos_musicales" ADD CONSTRAINT "archivos_musicales_banda_id_fkey" FOREIGN KEY ("banda_id") REFERENCES "bandas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "archivos_musicales" ADD CONSTRAINT "archivos_musicales_media_file_id_fkey" FOREIGN KEY ("media_file_id") REFERENCES "archivos_media"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "composiciones" ADD CONSTRAINT "composiciones_banda_id_fkey" FOREIGN KEY ("banda_id") REFERENCES "bandas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "composiciones" ADD CONSTRAINT "composiciones_autor_id_fkey" FOREIGN KEY ("autor_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pentagramas_composicion" ADD CONSTRAINT "pentagramas_composicion_composicion_id_fkey" FOREIGN KEY ("composicion_id") REFERENCES "composiciones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pentagramas_composicion" ADD CONSTRAINT "pentagramas_composicion_instrumento_catalogo_id_fkey" FOREIGN KEY ("instrumento_catalogo_id") REFERENCES "instrumentos_catalogo"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "compases_composicion" ADD CONSTRAINT "compases_composicion_composicion_id_fkey" FOREIGN KEY ("composicion_id") REFERENCES "composiciones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notas_eventos" ADD CONSTRAINT "notas_eventos_pentagrama_id_fkey" FOREIGN KEY ("pentagrama_id") REFERENCES "pentagramas_composicion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "archivos_partitura_io" ADD CONSTRAINT "archivos_partitura_io_composicion_id_fkey" FOREIGN KEY ("composicion_id") REFERENCES "composiciones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "archivos_partitura_io" ADD CONSTRAINT "archivos_partitura_io_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coreografias" ADD CONSTRAINT "coreografias_banda_id_fkey" FOREIGN KEY ("banda_id") REFERENCES "bandas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coreografias" ADD CONSTRAINT "coreografias_autor_id_fkey" FOREIGN KEY ("autor_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coreografias" ADD CONSTRAINT "coreografias_composicion_id_fkey" FOREIGN KEY ("composicion_id") REFERENCES "composiciones"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "escenas" ADD CONSTRAINT "escenas_coreografia_id_fkey" FOREIGN KEY ("coreografia_id") REFERENCES "coreografias"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "posiciones" ADD CONSTRAINT "posiciones_escena_id_fkey" FOREIGN KEY ("escena_id") REFERENCES "escenas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "posiciones" ADD CONSTRAINT "posiciones_estudiante_id_fkey" FOREIGN KEY ("estudiante_id") REFERENCES "estudiantes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repertorios" ADD CONSTRAINT "repertorios_banda_id_fkey" FOREIGN KEY ("banda_id") REFERENCES "bandas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repertorios" ADD CONSTRAINT "repertorios_partitura_id_fkey" FOREIGN KEY ("partitura_id") REFERENCES "archivos_musicales"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repertorios" ADD CONSTRAINT "repertorios_audio_id_fkey" FOREIGN KEY ("audio_id") REFERENCES "archivos_musicales"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repertorios" ADD CONSTRAINT "repertorios_coreografia_id_fkey" FOREIGN KEY ("coreografia_id") REFERENCES "coreografias"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repertorios" ADD CONSTRAINT "repertorios_evento_asignado_id_fkey" FOREIGN KEY ("evento_asignado_id") REFERENCES "eventos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bitacora_actividades" ADD CONSTRAINT "bitacora_actividades_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
