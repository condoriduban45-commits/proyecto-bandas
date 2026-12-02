# -*- coding: utf-8 -*-
"""Contenido textual del informe (compartido por los generadores MD/HTML/DOCX/PDF)."""
import json, os

BASE = '/home/user'
diag = json.load(open(f'{BASE}/work/diagramas.json', encoding='utf-8'))

def por_id(i):
    return next(d for d in diag if d['id'] == i)

ER = por_id('01-er-general')
ER_A = por_id('01b-er-banda')
ER_B = por_id('01c-er-musica')
COMP = por_id('02-componentes')
MODULOS = [d for d in diag if 'slug' in d]

META = {
 'auth': dict(rf='RF-01 … RF-03', tablas='roles · usuarios',
   actores='Administrador, Instructor, Asistente',
   punto='El control de acceso se resuelve con una matriz de permisos por rol (`RolePermissionMatrix`) que viaja en `currentPermissions`; cada módulo hace *guard* antes de habilitar botones de escritura, por lo que la seguridad no depende de ocultar el menú sino del estado.'),
 'dashboard': dict(rf='RF-04 … RF-05', tablas='todas (consulta agregada)',
   actores='Administrador, Instructor',
   punto='Es un componente de solo lectura: no persiste nada, agrega KPIs de todas las colecciones y sirve de lanzadera hacia los módulos estrella.'),
 'bandas': dict(rf='RF-06 … RF-08', tablas='bandas · usuarios',
   actores='Administrador, Instructor',
   punto='La banda activa es el filtro transversal del sistema: estudiantes, instrumentos, ensayos, eventos, coreografías y composiciones se leen siempre acotados a ella.'),
 'estudiantes': dict(rf='RF-09 … RF-12', tablas='estudiantes',
   actores='Instructor (escritura), Asistente (lectura)',
   punto='El padrón alimenta tres módulos aguas abajo: coreografías (integrantes en el campo), ensayos (hoja de asistencia) y reportes.'),
 'instrumentos': dict(rf='RF-13 … RF-17', tablas='instrumentos · asignaciones',
   actores='Instructor, Asistente',
   punto='El préstamo es una operación compuesta: crea la asignación, cambia el estado del instrumento y deja rastro en el historial; la devolución solo cierra la asignación vigente.'),
 'biblioteca': dict(rf='RF-18 … RF-21', tablas='archivos_musicales · partituras',
   actores='Instructor, Asistente',
   punto='Actúa como repositorio común: la misma obra puede ser repertorio de un evento y objeto de una coreografía.'),
 'repertorio': dict(rf='RF-22 … RF-25', tablas='repertorios',
   actores='Instructor, Administrador',
   punto='Es la pieza que une los tres módulos artísticos: obra (biblioteca) + coreografía (drill) + evento (agenda).'),
 'ensayos': dict(rf='RF-26 … RF-29', tablas='ensayos · asistencias',
   actores='Instructor, Asistente',
   punto='La asistencia se registra por ensayo y por estudiante con cuatro estados; el porcentaje se calcula al vuelo y alimenta los reportes.'),
 'eventos': dict(rf='RF-30 … RF-32', tablas='eventos',
   actores='Instructor, Asistente',
   punto='Cada evento puede arrastrar un repertorio completo, de modo que la banda sabe qué toca y qué coreografía monta en cada presentación.'),
 'partituras': dict(rf='RF-33 … RF-41', tablas='composiciones · pentagramas_composicion · compases_composicion · notas_eventos · instrumentos_catalogo · archivos_partitura_io',
   actores='Instructor, Administrador',
   punto='Módulo estrella. La lógica musical vive en `musicTheoryEngine` (transposición, capacidad de compás, catálogo de 141 instrumentos) y la síntesis en `scoreAudioPlayer` (16 perfiles tímbricos). El editor nunca escribe directo en el almacenamiento: usa `commitCompositionChange` con autoguardado.'),
 'coreografias': dict(rf='RF-42 … RF-50', tablas='coreografias · escenas · posiciones · trayectorias',
   actores='Instructor, Asistente',
   punto='Módulo estrella. `formationGenerators` concentra la geometría: formaciones paramétricas, escaneo de imagen (muestreo *farthest point*), distribución sobre trazos libres y métricas de pasos 8-a-5.'),
 'reportes': dict(rf='RF-51 … RF-54', tablas='todas (solo lectura)',
   actores='Administrador, Instructor',
   punto='No modifica datos: proyecta el estado a PDF/CSV mediante `exportHelpers` y la impresión del navegador.'),
 'respaldos': dict(rf='RF-55 … RF-58', tablas='respaldos',
   actores='Administrador',
   punto='Es el único módulo que opera sobre el almacenamiento completo: descarga el snapshot, lo valida y lo restaura; además verifica `/api/health` y `/api/schema`.'),
 'configuracion': dict(rf='RF-59 … RF-62', tablas='roles · usuarios',
   actores='Administrador',
   punto='Cambiar la matriz de permisos tiene efecto inmediato porque `currentPermissions` se deriva del rol del usuario en sesión.'),
}

TITULO = 'Informe técnico de diagramas UML y modelo de datos'
SISTEMA = 'MARCHCORE · Band Management System'
SUBTITULO = 'Diagrama entidad-relación, componentes, secuencias y casos de uso por módulo'
META_PORTADA = [
    ('Sistema', 'MARCHCORE — Sistema Integral de Gestión de Bandas de Guerra y Marching Bands'),
    ('Versión del software', '2.5.0'),
    ('Tipo de documento', 'Informe técnico de diseño (UML 2.x + modelo relacional)'),
    ('Metodología', 'Diagramas generados con Mermaid 11 y exportados a Markdown, HTML, DOCX y PDF'),
    ('Fecha', '30 de noviembre de 2026'),
    ('Stack del sistema', 'React 18.3.1 · TypeScript 5.6 · Vite 6.4 · Tailwind 3.4 · PostgreSQL/Supabase (23 tablas)'),
]

INTRO = [
 ('1.1 Objetivo del documento', [
   'Este informe documenta la arquitectura de MARCHCORE desde cuatro vistas complementarias: el **modelo de datos** (diagrama entidad-relación general de las 23 tablas), la **arquitectura de software** (diagrama de componentes agrupado por módulos), y el **comportamiento dinámico** de cada módulo mediante un **diagrama de secuencia** y un **diagrama de casos de uso**.',
   'El objetivo es que cualquier persona del equipo —o un docente evaluador— pueda entender *qué* guarda el sistema, *cómo* está partido en piezas y *qué hace* cada pieza, sin necesidad de leer el código fuente. Los diagramas se mantienen como texto (Mermaid) dentro de Markdown, de modo que el informe se puede versionar, editar y volver a exportar a DOCX/PDF sin salir del repositorio.']),
 ('1.2 Alcance', [
   'El sistema cubre la operación completa de una banda estudiantil: seguridad y roles, bandas, estudiantes, inventario y préstamo de instrumentos, biblioteca musical, planificación de repertorio, ensayos con asistencia, presentaciones y eventos, reportes, respaldos y configuración, más dos módulos estrella: **Creación de Partituras** y **Estudio de Coreografías** con simulador 2D.',
   'Quedan fuera del alcance de este informe los detalles de implementación de bajo nivel (componentes React internos, estilos) y el despliegue en la nube; se documentan únicamente en la medida en que afectan a las vistas UML.']),
 ('1.3 Arquitectura en una frase', [
   'Una SPA en React con un **estado global único** (`AppContext`) que actúa como fachada de datos: los módulos leen y escriben a través de ella, ella persiste en `localStorage` (modo offline) y en el snapshot JSON servido por el middleware de Vite, y ese snapshot replica la forma del esquema PostgreSQL de 23 tablas que se usa en producción. La **lógica de dominio** (teoría musical, geometría de formaciones, exportación, audio) está aislada en utilidades puras, lo que permite probarla y reutilizarla desde cualquier módulo.']),
 ('1.4 Convenciones de notación', [
   'Se usa **UML 2.x** para componentes, secuencias y casos de uso, y la **notación Chen/ER** para el modelo de datos. Los diagramas están escritos en **Mermaid**, que no incluye un tipo nativo de casos de uso: se representan con un diagrama de flujo que respeta la semántica UML (actores fuera del límite del sistema, casos de uso con forma de elipse, relaciones `include` y `extend` con línea punteada y estereotipo).',
   'En los diagramas de secuencia, `alt/else` representa flujos alternativos y las notas (`Note over`) aclaran reglas de negocio que no son visibles en el intercambio de mensajes.']),
]

CIERRE_ER = [
 ('2.2 Dominios del modelo', [
   'Las 23 tablas se agrupan en cuatro dominios que se corresponden con los módulos del sistema:',
   '**Seguridad:** `roles` y `usuarios`. La matriz de permisos se guarda como `JSONB`, lo que permite evolucionar el RBAC sin migraciones.',
   '**Organización de la banda:** `bandas` como raíz, de la que cuelgan `estudiantes`, `instrumentos` (con `responsable_estudiante_id`), `asignaciones` (préstamo instrumento→estudiante con fechas y autorizante), `ensayos`→`asistencias` y `eventos`.',
   '**Patrimonio musical:** `archivos_musicales` (obra, partitura, audio) alimenta `partituras` y `repertorios`; `repertorios` enlaza además con `coreografias` y `eventos`. El dominio de edición musical añade `composiciones` → `pentagramas_composicion` → `notas_eventos`, más `compases_composicion`, `instrumentos_catalogo` y `archivos_partitura_io` (registro de importaciones/exportaciones).',
   '**Coreografía:** `coreografias` → `escenas` → `posiciones` (coordenadas x/y y orientación por estudiante) y `trayectorias` (escena origen → escena destino, con tipo de curva).']),
 ('2.3 Relaciones clave', [
   '| Relación | Cardinalidad | Regla de negocio |',
   '|---|---|---|',
   '| `bandas` → `estudiantes`, `instrumentos`, `ensayos`, `eventos`, `coreografias`, `composiciones` | 1 : N (CASCADE) | Borrar una banda elimina en cascada su operación completa. |',
   '| `estudiantes` ↔ `instrumentos` vía `asignaciones` | N : M resuelta | El préstamo es temporal: se cierra con `fecha_devolucion` y conserva historial. |',
   '| `ensayos` → `asistencias` ← `estudiantes` | 1 : N | Una asistencia no puede existir sin ensayo ni estudiante. |',
   '| `coreografias` → `escenas` → `posiciones` | 1 : N : N | Cada escena guarda la foto del campo; las posiciones referencian al estudiante. |',
   '| `escenas` → `trayectorias` (origen y destino) | 2 FKs | La trayectoria conecta dos escenas consecutivas y define el dibujo del recorrido. |',
   '| `composiciones` → `pentagramas_composicion` → `notas_eventos` | 1 : N : N | Las notas viven en el pentagrama (instrumento) y se ubican por compás y pulso. |',
   '| `instrumentos_catalogo` → `pentagramas_composicion` | 1 : N | El catálogo (141 instrumentos) define clave, transposición y timbre del pentagrama. |',
   '| `repertorios` → `eventos` / `coreografias` / `archivos_musicales` | N : 1 opcional | Un repertorio combina obra + coreografía y se asigna a un evento. |']),
 ('2.4 Decisiones de diseño', [
   '**Esquema canónico vs snapshot operativo.** Las migraciones SQL (`supabase/migrations/001_marching_band_schema.sql` y `002_creacion_partituras_schema.sql`) son la fuente de verdad para producción; en desarrollo la app persiste un snapshot JSON con la misma forma. Por eso el diagrama ER describe las tablas y el diagrama de componentes muestra ambos caminos de persistencia.',
   '**Anacrusa y capacidad de compás.** La composición guarda `anacrusa_pulsos` y cada compás su `indicacion_compas`, de modo que el editor puede calcular cuántos pulsos caben sin almacenar esa información derivada.',
   '**Catálogo de instrumentos como dato, no como código.** `instrumentos_catalogo` (id textual) permite describir los 141 instrumentos con su clave, transposición y perfil tímbrico sin tocar el esquema.',
   '**Trazabilidad de importación/exportación.** `archivos_partitura_io` deja constancia de cada PDF/MIDI/MusicXML/PNG que sale del editor: útil para auditoría de material entregado a los estudiantes.']),
]

CIERRE_COMP = [
 ('3.2 Capas y responsabilidades', [
   '| Capa | Elementos | Responsabilidad |',
   '|---|---|---|',
   '| Presentación | `App.tsx` + 14 módulos + `AuthScreen` | Interfaz en español, navegación, RBAC visual y captura de intención del usuario. |',
   '| Dominio | `musicTheoryEngine`, `formationGenerators`, `exportHelpers`, `scoreAudioPlayer`, `audioEngine` | Reglas puras, sin React: se pueden probar de forma aislada. |',
   '| Estado | `AppContext`, `types/index.ts`, semillas | Fachada única de datos, contratos tipados, valores iniciales y notificaciones. |',
   '| Persistencia | `safeStorage`, middleware Vite (`/api/db`, `/api/health`, `/api/schema`), snapshot JSON, PostgreSQL | Guardar y recuperar el estado completo y servir el esquema. |']),
 ('3.3 Reglas de dependencia', [
   'Las dependencias siempre apuntan hacia abajo: **presentación → dominio → estado → persistencia**. Ningún módulo importa el middleware ni escribe en `localStorage`; si un componente necesita datos usa `useApp()`. Esto permite (a) reemplazar la persistencia sin tocar la UI, (b) ejecutar el sistema como archivo único (`marchcore.html`) donde la persistencia es `localStorage`, y (c) reutilizar las utilidades en pruebas automatizadas.',
   'Los dos módulos estrella dependen del mismo núcleo de dominio que el resto, y así el audio de la partitura se reutiliza para sincronizar el simulador de coreografías.']),
]

ANEXOS = [
 ('6.1 Cómo regenerar los diagramas', [
   'Los diagramas se escriben una sola vez en `work/diagramas.json` (Mermaid) y de allí se generan las imágenes y los cuatro formatos del informe:',
   '```bash',
   '# 1) renderizar todos los diagramas a PNG (2x) y SVG',
   'node work/render_diagramas.mjs        # requiere mermaid + playwright',
   '# 2) construir el informe en sus cuatro formatos',
   'python3 work/build_informe.py         # MD + HTML + DOCX',
   'node work/build_pdf.mjs               # PDF A4 horizontal',
   '```',
   'Para editar un diagrama basta cambiar su bloque `codigo` en `work/diagramas.json` y volver a ejecutar los dos comandos. También se puede copiar el bloque Mermaid del anexo 6.2 directamente a cualquier visor (GitHub, GitLab, Notion, VS Code, mermaid.live).']),
 ('6.3 Glosario', [
   '**RBAC:** control de acceso basado en roles (Administrador, Instructor, Asistente).',
   '**Anacrusa:** compás inicial incompleto (pickup) con menos pulsos que la cifra de compás.',
   '**Particella:** parte individual de un instrumento extraída de la partitura general.',
   '**8-a-5:** relación de paso usada en drill: 8 pasos para recorrer 5 yardas.',
   '**Hash:** línea de referencia del campo (hash trasero de 35 yardas y delantero de 65).',
   '**Timbre:** perfil de síntesis que distingue el sonido de cada instrumento en el motor de audio.',
   '**Snapshot:** copia completa del estado (JSON) que se persiste en el middleware y en los respaldos.']),
]
