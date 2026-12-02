# Informe técnico de diagramas UML y modelo de datos
**MARCHCORE · Band Management System** — Diagrama entidad-relación, componentes, secuencias y casos de uso por módulo

- **Sistema:** MARCHCORE — Sistema Integral de Gestión de Bandas de Guerra y Marching Bands
- **Versión del software:** 2.5.0
- **Tipo de documento:** Informe técnico de diseño (UML 2.x + modelo relacional)
- **Metodología:** Diagramas generados con Mermaid 11 y exportados a Markdown, HTML, DOCX y PDF
- **Fecha:** 30 de noviembre de 2026
- **Stack del sistema:** React 18.3.1 · TypeScript 5.6 · Vite 6.4 · Tailwind 3.4 · PostgreSQL/Supabase (23 tablas)

---


# Contenido

1. Introducción y convenciones
2. Diagrama entidad-relación general
3. Diagrama de componentes por módulos
4. Diagramas de secuencia y casos de uso por módulo (14 módulos)
5. Matriz de trazabilidad
6. Anexos (regeneración, código Mermaid, glosario)


# 1. Introducción y convenciones


## 1.1 Objetivo del documento

Este informe documenta la arquitectura de MARCHCORE desde cuatro vistas complementarias: el **modelo de datos** (diagrama entidad-relación general de las 23 tablas), la **arquitectura de software** (diagrama de componentes agrupado por módulos), y el **comportamiento dinámico** de cada módulo mediante un **diagrama de secuencia** y un **diagrama de casos de uso**.

El objetivo es que cualquier persona del equipo —o un docente evaluador— pueda entender *qué* guarda el sistema, *cómo* está partido en piezas y *qué hace* cada pieza, sin necesidad de leer el código fuente. Los diagramas se mantienen como texto (Mermaid) dentro de Markdown, de modo que el informe se puede versionar, editar y volver a exportar a DOCX/PDF sin salir del repositorio.


## 1.2 Alcance

El sistema cubre la operación completa de una banda estudiantil: seguridad y roles, bandas, estudiantes, inventario y préstamo de instrumentos, biblioteca musical, planificación de repertorio, ensayos con asistencia, presentaciones y eventos, reportes, respaldos y configuración, más dos módulos estrella: **Creación de Partituras** y **Estudio de Coreografías** con simulador 2D.

Quedan fuera del alcance de este informe los detalles de implementación de bajo nivel (componentes React internos, estilos) y el despliegue en la nube; se documentan únicamente en la medida en que afectan a las vistas UML.


## 1.3 Arquitectura en una frase

Una SPA en React con un **estado global único** (`AppContext`) que actúa como fachada de datos: los módulos leen y escriben a través de ella, ella persiste en `localStorage` (modo offline) y en el snapshot JSON servido por el middleware de Vite, y ese snapshot replica la forma del esquema PostgreSQL de 23 tablas que se usa en producción. La **lógica de dominio** (teoría musical, geometría de formaciones, exportación, audio) está aislada en utilidades puras, lo que permite probarla y reutilizarla desde cualquier módulo.


## 1.4 Convenciones de notación

Se usa **UML 2.x** para componentes, secuencias y casos de uso, y la **notación Chen/ER** para el modelo de datos. Los diagramas están escritos en **Mermaid**, que no incluye un tipo nativo de casos de uso: se representan con un diagrama de flujo que respeta la semántica UML (actores fuera del límite del sistema, casos de uso con forma de elipse, relaciones `include` y `extend` con línea punteada y estereotipo).

En los diagramas de secuencia, `alt/else` representa flujos alternativos y las notas (`Note over`) aclaran reglas de negocio que no son visibles en el intercambio de mensajes.


# 2. Diagrama entidad-relación general


## 2.1 Diagrama

Modelo relacional completo de MARCHCORE. Se organiza en cuatro dominios: seguridad (ROLES, USUARIOS), organización de la banda (BANDAS, ESTUDIANTES, INSTRUMENTOS, ASIGNACIONES, ENSAYOS, ASISTENCIAS, EVENTOS), patrimonio musical (ARCHIVOS_MUSICALES, PARTITURAS, REPERTORIOS, COMPOSICIONES, PENTAGRAMAS_COMPOSICION, COMPASES_COMPOSICION, NOTAS_EVENTOS, INSTRUMENTOS_CATALOGO, ARCHIVOS_PARTITURA_IO) y coreografía (COREOGRAFIAS, ESCENAS, POSICIONES, TRAYECTORIAS). El esquema canónico vive en supabase/migrations/001 y 002; la app trabaja sobre un snapshot JSON con la misma forma.

![Figura 1. Modelo entidad-relación de MARCHCORE (23 tablas).](docs/img/01-er-general.png)

*Figura 1. Modelo entidad-relación de MARCHCORE (23 tablas).*


### 2.1.1 Vistas por dominio (detalle legible)

El diagrama general permite ver la estructura completa; estas dos vistas lo desglosan por dominio para leer con comodidad cada entidad y sus claves.

Detalle legible del dominio operativo: seguridad (ROLES, USUARIOS), estructura de la banda (BANDAS, ESTUDIANTES, INSTRUMENTOS), circulación de instrumentos (ASIGNACIONES), agenda (ENSAYOS, ASISTENCIAS, EVENTOS), material (ARCHIVOS_MUSICALES, REPERTORIOS) y respaldos.

![Figura 1a. Dominio de seguridad y operación de la banda.](docs/img/01b-er-banda.png)

*Figura 1a. Dominio de seguridad y operación de la banda.*

Detalle legible del dominio creativo: composiciones y su desglose en pentagramas, compases y notas, catálogo de instrumentos y registro de importaciones/exportaciones; coreografías con escenas, posiciones y trayectorias.

![Figura 1b. Dominio de partituras y coreografía.](docs/img/01c-er-musica.png)

*Figura 1b. Dominio de partituras y coreografía.*


## 2.2 Dominios del modelo

Las 23 tablas se agrupan en cuatro dominios que se corresponden con los módulos del sistema:

**Seguridad:** `roles` y `usuarios`. La matriz de permisos se guarda como `JSONB`, lo que permite evolucionar el RBAC sin migraciones.

**Organización de la banda:** `bandas` como raíz, de la que cuelgan `estudiantes`, `instrumentos` (con `responsable_estudiante_id`), `asignaciones` (préstamo instrumento→estudiante con fechas y autorizante), `ensayos`→`asistencias` y `eventos`.

**Patrimonio musical:** `archivos_musicales` (obra, partitura, audio) alimenta `partituras` y `repertorios`; `repertorios` enlaza además con `coreografias` y `eventos`. El dominio de edición musical añade `composiciones` → `pentagramas_composicion` → `notas_eventos`, más `compases_composicion`, `instrumentos_catalogo` y `archivos_partitura_io` (registro de importaciones/exportaciones).

**Coreografía:** `coreografias` → `escenas` → `posiciones` (coordenadas x/y y orientación por estudiante) y `trayectorias` (escena origen → escena destino, con tipo de curva).


## 2.3 Relaciones clave

| Relación | Cardinalidad | Regla de negocio |

|---|---|---|

| `bandas` → `estudiantes`, `instrumentos`, `ensayos`, `eventos`, `coreografias`, `composiciones` | 1 : N (CASCADE) | Borrar una banda elimina en cascada su operación completa. |

| `estudiantes` ↔ `instrumentos` vía `asignaciones` | N : M resuelta | El préstamo es temporal: se cierra con `fecha_devolucion` y conserva historial. |

| `ensayos` → `asistencias` ← `estudiantes` | 1 : N | Una asistencia no puede existir sin ensayo ni estudiante. |

| `coreografias` → `escenas` → `posiciones` | 1 : N : N | Cada escena guarda la foto del campo; las posiciones referencian al estudiante. |

| `escenas` → `trayectorias` (origen y destino) | 2 FKs | La trayectoria conecta dos escenas consecutivas y define el dibujo del recorrido. |

| `composiciones` → `pentagramas_composicion` → `notas_eventos` | 1 : N : N | Las notas viven en el pentagrama (instrumento) y se ubican por compás y pulso. |

| `instrumentos_catalogo` → `pentagramas_composicion` | 1 : N | El catálogo (141 instrumentos) define clave, transposición y timbre del pentagrama. |

| `repertorios` → `eventos` / `coreografias` / `archivos_musicales` | N : 1 opcional | Un repertorio combina obra + coreografía y se asigna a un evento. |


## 2.4 Decisiones de diseño

**Esquema canónico vs snapshot operativo.** Las migraciones SQL (`supabase/migrations/001_marching_band_schema.sql` y `002_creacion_partituras_schema.sql`) son la fuente de verdad para producción; en desarrollo la app persiste un snapshot JSON con la misma forma. Por eso el diagrama ER describe las tablas y el diagrama de componentes muestra ambos caminos de persistencia.

**Anacrusa y capacidad de compás.** La composición guarda `anacrusa_pulsos` y cada compás su `indicacion_compas`, de modo que el editor puede calcular cuántos pulsos caben sin almacenar esa información derivada.

**Catálogo de instrumentos como dato, no como código.** `instrumentos_catalogo` (id textual) permite describir los 141 instrumentos con su clave, transposición y perfil tímbrico sin tocar el esquema.

**Trazabilidad de importación/exportación.** `archivos_partitura_io` deja constancia de cada PDF/MIDI/MusicXML/PNG que sale del editor: útil para auditoría de material entregado a los estudiantes.


# 3. Diagrama de componentes por módulos


## 3.1 Diagrama

Arquitectura en cuatro capas: presentación (un componente por módulo, agrupados en cuatro familias), dominio (utilidades puras sin React), estado (AppContext + contratos TypeScript + semillas) y persistencia (localStorage offline, middleware Vite y PostgreSQL/Supabase). Las flechas entre capas muestran la dirección única de dependencia: presentación → dominio → estado → persistencia; ningún módulo accede al almacenamiento directamente.

![Figura 2. Componentes del sistema agrupados por capas y módulos.](docs/img/02-componentes.png)

*Figura 2. Componentes del sistema agrupados por capas y módulos.*


## 3.2 Capas y responsabilidades

| Capa | Elementos | Responsabilidad |

|---|---|---|

| Presentación | `App.tsx` + 14 módulos + `AuthScreen` | Interfaz en español, navegación, RBAC visual y captura de intención del usuario. |

| Dominio | `musicTheoryEngine`, `formationGenerators`, `exportHelpers`, `scoreAudioPlayer`, `audioEngine` | Reglas puras, sin React: se pueden probar de forma aislada. |

| Estado | `AppContext`, `types/index.ts`, semillas | Fachada única de datos, contratos tipados, valores iniciales y notificaciones. |

| Persistencia | `safeStorage`, middleware Vite (`/api/db`, `/api/health`, `/api/schema`), snapshot JSON, PostgreSQL | Guardar y recuperar el estado completo y servir el esquema. |


## 3.3 Reglas de dependencia

Las dependencias siempre apuntan hacia abajo: **presentación → dominio → estado → persistencia**. Ningún módulo importa el middleware ni escribe en `localStorage`; si un componente necesita datos usa `useApp()`. Esto permite (a) reemplazar la persistencia sin tocar la UI, (b) ejecutar el sistema como archivo único (`marchcore.html`) donde la persistencia es `localStorage`, y (c) reutilizar las utilidades en pruebas automatizadas.

Los dos módulos estrella dependen del mismo núcleo de dominio que el resto, y así el audio de la partitura se reutiliza para sincronizar el simulador de coreografías.


# 4. Diagramas de secuencia y casos de uso por módulo

Cada módulo se documenta con dos vistas: **casos de uso** (qué puede hacer cada actor) y **secuencia** (cómo colaboran los objetos para lograrlo). El orden de los módulos sigue el menú de la aplicación.


## 4.1 Autenticación y Control de Acceso (RBAC)

El usuario se identifica en AuthScreen; AppContext valida las credenciales contra db.usuarios, recupera el rol y su matriz de permisos y persiste la sesión. Toda pantalla consulta currentPermissions antes de habilitar acciones de escritura, por lo que un Asistente ve la interfaz en modo lectura en los módulos que no le corresponden.

| Actores | Requisitos | Tablas |
|---|---|---|
| Administrador, Instructor, Asistente | RF-01 … RF-03 | roles · usuarios |


### 4.1.1 Casos de uso

![Figura 3. Casos de uso del módulo Autenticación y Control de Acceso (RBAC).](docs/img/u-auth.png)

*Figura 3. Casos de uso del módulo Autenticación y Control de Acceso (RBAC).*


### 4.1.2 Diagrama de secuencia

![Figura 4. Secuencia del módulo Autenticación y Control de Acceso (RBAC).](docs/img/s-auth.png)

*Figura 4. Secuencia del módulo Autenticación y Control de Acceso (RBAC).*

**Punto clave de diseño:** El control de acceso se resuelve con una matriz de permisos por rol (`RolePermissionMatrix`) que viaja en `currentPermissions`; cada módulo hace *guard* antes de habilitar botones de escritura, por lo que la seguridad no depende de ocultar el menú sino del estado.


## 4.2 Panel Principal (Dashboard)

Vista de mando: agrega indicadores de todas las colecciones del estado (bandas, estudiantes, instrumentos disponibles/prestados, ensayos y eventos próximos, obras del repertorio, avance de coreografías) y ofrece accesos directos a los módulos estrella.

| Actores | Requisitos | Tablas |
|---|---|---|
| Administrador, Instructor | RF-04 … RF-05 | todas (consulta agregada) |


### 4.2.1 Casos de uso

![Figura 5. Casos de uso del módulo Panel Principal (Dashboard).](docs/img/u-dashboard.png)

*Figura 5. Casos de uso del módulo Panel Principal (Dashboard).*


### 4.2.2 Diagrama de secuencia

![Figura 6. Secuencia del módulo Panel Principal (Dashboard).](docs/img/s-dashboard.png)

*Figura 6. Secuencia del módulo Panel Principal (Dashboard).*

**Punto clave de diseño:** Es un componente de solo lectura: no persiste nada, agrega KPIs de todas las colecciones y sirve de lanzadera hacia los módulos estrella.


## 4.3 Gestión de Bandas

Alta, edición y baja de bandas escolares con institución, ubicación, instructor responsable, fecha de creación y logotipo. La banda activa condiciona el resto de los módulos (estudiantes, instrumentos, ensayos, coreografías y composiciones se filtran por banda).

| Actores | Requisitos | Tablas |
|---|---|---|
| Administrador, Instructor | RF-06 … RF-08 | bandas · usuarios |


### 4.3.1 Casos de uso

![Figura 7. Casos de uso del módulo Gestión de Bandas.](docs/img/u-bandas.png)

*Figura 7. Casos de uso del módulo Gestión de Bandas.*


### 4.3.2 Diagrama de secuencia

![Figura 8. Secuencia del módulo Gestión de Bandas.](docs/img/s-bandas.png)

*Figura 8. Secuencia del módulo Gestión de Bandas.*

**Punto clave de diseño:** La banda activa es el filtro transversal del sistema: estudiantes, instrumentos, ensayos, eventos, coreografías y composiciones se leen siempre acotados a ella.


## 4.4 Estudiantes

Padrón de integrantes con datos personales, instrumento, sección (Viento Metal, Viento Madera, Percusión, Guardia de Honor), talla de uniforme, contacto del tutor y estado activo. Alimenta la lista de integrantes de coreografías y la toma de asistencia.

| Actores | Requisitos | Tablas |
|---|---|---|
| Instructor (escritura), Asistente (lectura) | RF-09 … RF-12 | estudiantes |


### 4.4.1 Casos de uso

![Figura 9. Casos de uso del módulo Estudiantes.](docs/img/u-estudiantes.png)

*Figura 9. Casos de uso del módulo Estudiantes.*


### 4.4.2 Diagrama de secuencia

![Figura 10. Secuencia del módulo Estudiantes.](docs/img/s-estudiantes.png)

*Figura 10. Secuencia del módulo Estudiantes.*

**Punto clave de diseño:** El padrón alimenta tres módulos aguas abajo: coreografías (integrantes en el campo), ensayos (hoja de asistencia) y reportes.


## 4.5 Control de Instrumentos y Préstamos

Inventario con número de serie, marca, modelo, estado (Disponible, Prestado, En Mantenimiento, Dañado) y responsable. Registra préstamos y devoluciones con fecha, y mantiene el historial de asignaciones por estudiante.

| Actores | Requisitos | Tablas |
|---|---|---|
| Instructor, Asistente | RF-13 … RF-17 | instrumentos · asignaciones |


### 4.5.1 Casos de uso

![Figura 11. Casos de uso del módulo Control de Instrumentos y Préstamos.](docs/img/u-instrumentos.png)

*Figura 11. Casos de uso del módulo Control de Instrumentos y Préstamos.*


### 4.5.2 Diagrama de secuencia

![Figura 12. Secuencia del módulo Control de Instrumentos y Préstamos.](docs/img/s-instrumentos.png)

*Figura 12. Secuencia del módulo Control de Instrumentos y Préstamos.*

**Punto clave de diseño:** El préstamo es una operación compuesta: crea la asignación, cambia el estado del instrumento y deja rastro en el historial; la devolución solo cierra la asignación vigente.


## 4.6 Biblioteca Musical

Catálogo de obras, partituras, audios y material de estudio con búsqueda por título, compositor, género y dificultad. Cada archivo musical puede vincularse a partituras, al repertorio y a una coreografía.

| Actores | Requisitos | Tablas |
|---|---|---|
| Instructor, Asistente | RF-18 … RF-21 | archivos_musicales · partituras |


### 4.6.1 Casos de uso

![Figura 13. Casos de uso del módulo Biblioteca Musical.](docs/img/u-biblioteca.png)

*Figura 13. Casos de uso del módulo Biblioteca Musical.*


### 4.6.2 Diagrama de secuencia

![Figura 14. Secuencia del módulo Biblioteca Musical.](docs/img/s-biblioteca.png)

*Figura 14. Secuencia del módulo Biblioteca Musical.*

**Punto clave de diseño:** Actúa como repositorio común: la misma obra puede ser repertorio de un evento y objeto de una coreografía.


## 4.7 Planificación Musical (Repertorio)

Arma el programa de cada presentación combinando obra + audio + coreografía + evento asignado, con orden de ejecución y duración estimada. Es el puente entre la biblioteca, las coreografías y la agenda de eventos.

| Actores | Requisitos | Tablas |
|---|---|---|
| Instructor, Administrador | RF-22 … RF-25 | repertorios |


### 4.7.1 Casos de uso

![Figura 15. Casos de uso del módulo Planificación Musical (Repertorio).](docs/img/u-repertorio.png)

*Figura 15. Casos de uso del módulo Planificación Musical (Repertorio).*


### 4.7.2 Diagrama de secuencia

![Figura 16. Secuencia del módulo Planificación Musical (Repertorio).](docs/img/s-repertorio.png)

*Figura 16. Secuencia del módulo Planificación Musical (Repertorio).*

**Punto clave de diseño:** Es la pieza que une los tres módulos artísticos: obra (biblioteca) + coreografía (drill) + evento (agenda).


## 4.8 Ensayos y Asistencia

Programa ensayos por fecha, hora, lugar, banda y objetivo de trabajo, y toma asistencia marcando Presente / Ausente / Tarde / Justificado por estudiante. Calcula el porcentaje de asistencia para los reportes.

| Actores | Requisitos | Tablas |
|---|---|---|
| Instructor, Asistente | RF-26 … RF-29 | ensayos · asistencias |


### 4.8.1 Casos de uso

![Figura 17. Casos de uso del módulo Ensayos y Asistencia.](docs/img/u-ensayos.png)

*Figura 17. Casos de uso del módulo Ensayos y Asistencia.*


### 4.8.2 Diagrama de secuencia

![Figura 18. Secuencia del módulo Ensayos y Asistencia.](docs/img/s-ensayos.png)

*Figura 18. Secuencia del módulo Ensayos y Asistencia.*

**Punto clave de diseño:** La asistencia se registra por ensayo y por estudiante con cuatro estados; el porcentaje se calcula al vuelo y alimenta los reportes.


## 4.9 Presentaciones y Eventos

Agenda de presentaciones cívicas, desfiles, festivales y concursos: nombre, fecha y hora, lugar, banda, tipo y estado. Cada evento puede tener asociado un repertorio y un croquis de coreografía.

| Actores | Requisitos | Tablas |
|---|---|---|
| Instructor, Asistente | RF-30 … RF-32 | eventos |


### 4.9.1 Casos de uso

![Figura 19. Casos de uso del módulo Presentaciones y Eventos.](docs/img/u-eventos.png)

*Figura 19. Casos de uso del módulo Presentaciones y Eventos.*


### 4.9.2 Diagrama de secuencia

![Figura 20. Secuencia del módulo Presentaciones y Eventos.](docs/img/s-eventos.png)

*Figura 20. Secuencia del módulo Presentaciones y Eventos.*

**Punto clave de diseño:** Cada evento puede arrastrar un repertorio completo, de modo que la banda sabe qué toca y qué coreografía monta en cada presentación.


## 4.10 Creación de Partituras (módulo estrella)

Editor de partituras sobre SVG: pentagramas por instrumento con transposición real, figuras, alteraciones, dinámicas, compases y anacrusas, entrada por teclado/MIDI, reproducción sintetizada por timbre y exportación a PDF/MIDI/MusicXML/PNG/JSON. El cambio de composición se guarda con autoguardado.

| Actores | Requisitos | Tablas |
|---|---|---|
| Instructor, Administrador | RF-33 … RF-41 | composiciones · pentagramas_composicion · compases_composicion · notas_eventos · instrumentos_catalogo · archivos_partitura_io |


### 4.10.1 Casos de uso

![Figura 21. Casos de uso del módulo Creación de Partituras (módulo estrella).](docs/img/u-partituras.png)

*Figura 21. Casos de uso del módulo Creación de Partituras (módulo estrella).*


### 4.10.2 Diagrama de secuencia

![Figura 22. Secuencia del módulo Creación de Partituras (módulo estrella).](docs/img/s-partituras.png)

*Figura 22. Secuencia del módulo Creación de Partituras (módulo estrella).*

**Punto clave de diseño:** Módulo estrella. La lógica musical vive en `musicTheoryEngine` (transposición, capacidad de compás, catálogo de 141 instrumentos) y la síntesis en `scoreAudioPlayer` (16 perfiles tímbricos). El editor nunca escribe directo en el almacenamiento: usa `commitCompositionChange` con autoguardado.


## 4.11 Estudio de Coreografías (módulo estrella)

Diseño de drill sobre campo de 100 yardas: escenas con conteos y compases, formaciones matemáticas, forma libre dibujada, formación escaneada desde una imagen, figuras humanas arrastrables, trayectorias y simulador 2D animado sincronizado con la música de la obra vinculada.

| Actores | Requisitos | Tablas |
|---|---|---|
| Instructor, Asistente | RF-42 … RF-50 | coreografias · escenas · posiciones · trayectorias |


### 4.11.1 Casos de uso

![Figura 23. Casos de uso del módulo Estudio de Coreografías (módulo estrella).](docs/img/u-coreografias.png)

*Figura 23. Casos de uso del módulo Estudio de Coreografías (módulo estrella).*


### 4.11.2 Diagrama de secuencia

![Figura 24. Secuencia del módulo Estudio de Coreografías (módulo estrella).](docs/img/s-coreografias.png)

*Figura 24. Secuencia del módulo Estudio de Coreografías (módulo estrella).*

**Punto clave de diseño:** Módulo estrella. `formationGenerators` concentra la geometría: formaciones paramétricas, escaneo de imagen (muestreo *farthest point*), distribución sobre trazos libres y métricas de pasos 8-a-5.


## 4.12 Reportes (PDF / Excel)

Genera documentos imprimibles y hojas de cálculo a partir del estado: plantillas de banda, inventario, préstamos, asistencias, repertorio, eventos y coordenadas de coreografía. Usa exportHelpers y la impresión del navegador para el PDF.

| Actores | Requisitos | Tablas |
|---|---|---|
| Administrador, Instructor | RF-51 … RF-54 | todas (solo lectura) |


### 4.12.1 Casos de uso

![Figura 25. Casos de uso del módulo Reportes (PDF / Excel).](docs/img/u-reportes.png)

*Figura 25. Casos de uso del módulo Reportes (PDF / Excel).*


### 4.12.2 Diagrama de secuencia

![Figura 26. Secuencia del módulo Reportes (PDF / Excel).](docs/img/s-reportes.png)

*Figura 26. Secuencia del módulo Reportes (PDF / Excel).*

**Punto clave de diseño:** No modifica datos: proyecta el estado a PDF/CSV mediante `exportHelpers` y la impresión del navegador.


## 4.13 Backups y Base de Datos

Respaldo y restauración del sistema completo en JSON, verificación de salud del almacenamiento (/api/health), consulta del esquema SQL canónico y reinicio a datos semilla. Registra cada respaldo en db.respaldos.

| Actores | Requisitos | Tablas |
|---|---|---|
| Administrador | RF-55 … RF-58 | respaldos |


### 4.13.1 Casos de uso

![Figura 27. Casos de uso del módulo Backups y Base de Datos.](docs/img/u-respaldos.png)

*Figura 27. Casos de uso del módulo Backups y Base de Datos.*


### 4.13.2 Diagrama de secuencia

![Figura 28. Secuencia del módulo Backups y Base de Datos.](docs/img/s-respaldos.png)

*Figura 28. Secuencia del módulo Backups y Base de Datos.*

**Punto clave de diseño:** Es el único módulo que opera sobre el almacenamiento completo: descarga el snapshot, lo valida y lo restaura; además verifica `/api/health` y `/api/schema`.


## 4.14 Configuración y Roles

Administra roles y su matriz de permisos (crear, editar, eliminar por recurso), datos institucionales del sistema, preferencias de interfaz y credenciales de usuario. Los cambios se reflejan de inmediato en el RBAC de todos los módulos.

| Actores | Requisitos | Tablas |
|---|---|---|
| Administrador | RF-59 … RF-62 | roles · usuarios |


### 4.14.1 Casos de uso

![Figura 29. Casos de uso del módulo Configuración y Roles.](docs/img/u-configuracion.png)

*Figura 29. Casos de uso del módulo Configuración y Roles.*


### 4.14.2 Diagrama de secuencia

![Figura 30. Secuencia del módulo Configuración y Roles.](docs/img/s-configuracion.png)

*Figura 30. Secuencia del módulo Configuración y Roles.*

**Punto clave de diseño:** Cambiar la matriz de permisos tiene efecto inmediato porque `currentPermissions` se deriva del rol del usuario en sesión.


# 5. Matriz de trazabilidad

Relación entre cada módulo, sus requisitos funcionales, las tablas que toca y las utilidades de dominio que reutiliza.

| Módulo | Requisitos | Tablas principales | Utilidades de dominio |
|---|---|---|---|
| 1. Autenticación y Control de Acceso (RBAC) | RF-01 … RF-03 | roles · usuarios | RolePermissionMatrix · safeStorage |
| 2. Panel Principal (Dashboard) | RF-04 … RF-05 | todas (consulta agregada) | — |
| 3. Gestión de Bandas | RF-06 … RF-08 | bandas · usuarios | — |
| 4. Estudiantes | RF-09 … RF-12 | estudiantes | — |
| 5. Control de Instrumentos y Préstamos | RF-13 … RF-17 | instrumentos · asignaciones | — |
| 6. Biblioteca Musical | RF-18 … RF-21 | archivos_musicales · partituras | exportHelpers |
| 7. Planificación Musical (Repertorio) | RF-22 … RF-25 | repertorios | — |
| 8. Ensayos y Asistencia | RF-26 … RF-29 | ensayos · asistencias | — |
| 9. Presentaciones y Eventos | RF-30 … RF-32 | eventos | — |
| 10. Creación de Partituras (módulo estrella) | RF-33 … RF-41 | composiciones · pentagramas_composicion · compases_composicion · notas_eventos · instrumentos_catalogo · archivos_partitura_io | musicTheoryEngine · scoreAudioPlayer · exportHelpers |
| 11. Estudio de Coreografías (módulo estrella) | RF-42 … RF-50 | coreografias · escenas · posiciones · trayectorias | formationGenerators · scoreAudioPlayer · exportHelpers |
| 12. Reportes (PDF / Excel) | RF-51 … RF-54 | todas (solo lectura) | exportHelpers |
| 13. Backups y Base de Datos | RF-55 … RF-58 | respaldos | — |
| 14. Configuración y Roles | RF-59 … RF-62 | roles · usuarios | RolePermissionMatrix |


# 6. Anexos


## 6.1 Cómo regenerar los diagramas

Los diagramas se escriben una sola vez en `work/diagramas.json` (Mermaid) y de allí se generan las imágenes y los cuatro formatos del informe:

```bash

# 1) renderizar todos los diagramas a PNG (2x) y SVG

node work/render_diagramas.mjs        # requiere mermaid + playwright

# 2) construir el informe en sus cuatro formatos

python3 work/build_informe.py         # MD + HTML + DOCX

node work/build_pdf.mjs               # PDF A4 horizontal

```

Para editar un diagrama basta cambiar su bloque `codigo` en `work/diagramas.json` y volver a ejecutar los dos comandos. También se puede copiar el bloque Mermaid del anexo 6.2 directamente a cualquier visor (GitHub, GitLab, Notion, VS Code, mermaid.live).


## 6.2 Código Mermaid de todos los diagramas

Copia cualquiera de estos bloques en mermaid.live, GitHub, Notion o VS Code para editarlo y volver a renderizarlo.


**Diagrama Entidad-Relación general (23 tablas)**

```mermaid
erDiagram
    ROLES ||--o{ USUARIOS : asigna
    USUARIOS ||--o{ BANDAS : dirige
    USUARIOS ||--o{ COREOGRAFIAS : autoriza
    USUARIOS ||--o{ RESPALDOS : genera
    BANDAS ||--o{ ESTUDIANTES : tiene
    BANDAS ||--o{ INSTRUMENTOS : posee
    BANDAS ||--o{ ARCHIVOS_MUSICALES : archiva
    BANDAS ||--o{ PARTITURAS : documenta
    BANDAS ||--o{ COREOGRAFIAS : monta
    BANDAS ||--o{ ENSAYOS : programa
    BANDAS ||--o{ EVENTOS : presenta
    BANDAS ||--o{ REPERTORIOS : planifica
    BANDAS ||--o{ COMPOSICIONES : edita
    ESTUDIANTES ||--o{ ASIGNACIONES : recibe
    INSTRUMENTOS ||--o{ ASIGNACIONES : presta
    ESTUDIANTES ||--o{ ASISTENCIAS : registra
    ESTUDIANTES ||--o{ POSICIONES : ocupa
    ARCHIVOS_MUSICALES ||--o{ PARTITURAS : contiene
    ARCHIVOS_MUSICALES ||--o{ REPERTORIOS : suena
    COREOGRAFIAS ||--o{ ESCENAS : divide
    COREOGRAFIAS ||--o{ TRAYECTORIAS : traza
    ESCENAS ||--o{ POSICIONES : ubica
    ESCENAS ||--o{ TRAYECTORIAS : origen
    ENSAYOS ||--o{ ASISTENCIAS : toma_lista
    EVENTOS ||--o{ REPERTORIOS : asigna
    COMPOSICIONES ||--o{ PENTAGRAMAS_COMPOSICION : contiene
    COMPOSICIONES ||--o{ COMPASES_COMPOSICION : estructura
    PENTAGRAMAS_COMPOSICION ||--o{ NOTAS_EVENTOS : anota
    INSTRUMENTOS_CATALOGO ||--o{ PENTAGRAMAS_COMPOSICION : define

    ROLES {
        uuid id PK
        varchar codigo
        varchar nombre
        jsonb permisos
    }
    USUARIOS {
        uuid id PK
        uuid rol_id FK
        varchar nombre
        varchar email
        text password_hash
        boolean activo
    }
    BANDAS {
        uuid id PK
        varchar nombre
        varchar institucion
        varchar ubicacion
        uuid instructor_id FK
    }
    ESTUDIANTES {
        uuid id PK
        uuid banda_id FK
        varchar nombres
        varchar instrumento
        varchar seccion
        boolean activo
    }
    INSTRUMENTOS {
        uuid id PK
        uuid banda_id FK
        varchar numero_serie
        varchar tipo
        varchar estado
        uuid responsable_estudiante_id FK
    }
    ASIGNACIONES {
        uuid id PK
        uuid instrumento_id FK
        uuid estudiante_id FK
        date fecha_entrega
        date fecha_devolucion
        uuid autorizado_por FK
    }
    ARCHIVOS_MUSICALES {
        uuid id PK
        uuid banda_id FK
        varchar titulo
        varchar tipo
        text url_archivo
    }
    PARTITURAS {
        uuid id PK
        uuid archivo_musical_id FK
        uuid banda_id FK
        varchar instrumento
    }
    COREOGRAFIAS {
        uuid id PK
        uuid banda_id FK
        varchar titulo
        integer bpm
        uuid autor_id FK
    }
    ESCENAS {
        uuid id PK
        uuid coreografia_id FK
        integer orden
        integer conteos
        varchar formacion
    }
    POSICIONES {
        uuid id PK
        uuid escena_id FK
        uuid estudiante_id FK
        numeric x
        numeric y
        numeric orientacion
    }
    TRAYECTORIAS {
        uuid id PK
        uuid coreografia_id FK
        uuid escena_origen_id FK
        uuid escena_destino_id FK
        varchar tipo
    }
    ENSAYOS {
        uuid id PK
        uuid banda_id FK
        date fecha
        varchar lugar
        integer duracion_min
    }
    ASISTENCIAS {
        uuid id PK
        uuid ensayo_id FK
        uuid estudiante_id FK
        varchar estado
    }
    EVENTOS {
        uuid id PK
        uuid banda_id FK
        varchar nombre
        timestamptz fecha
        varchar lugar
    }
    REPERTORIOS {
        uuid id PK
        uuid banda_id FK
        uuid partitura_id FK
        uuid audio_id FK
        uuid coreografia_id FK
        uuid evento_asignado_id FK
    }
    RESPALDOS {
        uuid id PK
        uuid usuario_id FK
        varchar nombre
        timestamptz creado_en
    }
    INSTRUMENTOS_CATALOGO {
        varchar id PK
        varchar nombre
        varchar familia
        varchar timbre
    }
    COMPOSICIONES {
        uuid id PK
        uuid banda_id FK
        varchar titulo
        varchar indicacion_compas
        integer bpm
        integer anacrusa_pulsos
        uuid autor_id FK
    }
    PENTAGRAMAS_COMPOSICION {
        uuid id PK
        uuid composicion_id FK
        varchar instrumento_catalogo_id FK
        varchar clave
        integer semitonos_transposicion
    }
    COMPASES_COMPOSICION {
        uuid id PK
        uuid composicion_id FK
        integer numero
        varchar indicacion_compas
    }
    NOTAS_EVENTOS {
        uuid id PK
        uuid pentagrama_id FK
        integer compas
        numeric pulso_inicio
        varchar duracion
        integer midi_concierto
    }
    ARCHIVOS_PARTITURA_IO {
        uuid id PK
        uuid composicion_id FK
        varchar formato
        uuid usuario_id FK
    }
```


**Vista por dominio A — seguridad y operación de la banda**

```mermaid
erDiagram
    ROLES ||--o{ USUARIOS : asigna
    USUARIOS ||--o{ BANDAS : dirige
    USUARIOS ||--o{ ASIGNACIONES : autoriza
    USUARIOS ||--o{ RESPALDOS : genera
    BANDAS ||--o{ ESTUDIANTES : tiene
    BANDAS ||--o{ INSTRUMENTOS : posee
    BANDAS ||--o{ ENSAYOS : programa
    BANDAS ||--o{ EVENTOS : presenta
    BANDAS ||--o{ ARCHIVOS_MUSICALES : archiva
    BANDAS ||--o{ REPERTORIOS : planifica
    ESTUDIANTES ||--o{ ASIGNACIONES : recibe
    INSTRUMENTOS ||--o{ ASIGNACIONES : presta
    ESTUDIANTES ||--o{ ASISTENCIAS : registra
    ENSAYOS ||--o{ ASISTENCIAS : toma_lista
    EVENTOS ||--o{ REPERTORIOS : asigna
    ARCHIVOS_MUSICALES ||--o{ REPERTORIOS : suena

    ROLES {
        uuid id PK
        varchar codigo
        jsonb permisos
    }
    USUARIOS {
        uuid id PK
        uuid rol_id FK
        varchar nombre
        varchar email
        boolean activo
    }
    BANDAS {
        uuid id PK
        varchar nombre
        varchar institucion
        uuid instructor_id FK
    }
    ESTUDIANTES {
        uuid id PK
        uuid banda_id FK
        varchar nombres
        varchar instrumento
        boolean activo
    }
    INSTRUMENTOS {
        uuid id PK
        uuid banda_id FK
        varchar numero_serie
        varchar estado
        uuid responsable_estudiante_id FK
    }
    ASIGNACIONES {
        uuid id PK
        uuid instrumento_id FK
        uuid estudiante_id FK
        date fecha_entrega
        date fecha_devolucion
        uuid autorizado_por FK
    }
    ENSAYOS {
        uuid id PK
        uuid banda_id FK
        date fecha
        varchar lugar
    }
    ASISTENCIAS {
        uuid id PK
        uuid ensayo_id FK
        uuid estudiante_id FK
        varchar estado
    }
    EVENTOS {
        uuid id PK
        uuid banda_id FK
        varchar nombre
        timestamptz fecha
    }
    ARCHIVOS_MUSICALES {
        uuid id PK
        uuid banda_id FK
        varchar titulo
        varchar tipo
    }
    REPERTORIOS {
        uuid id PK
        uuid banda_id FK
        uuid partitura_id FK
        uuid audio_id FK
        uuid coreografia_id FK
        uuid evento_asignado_id FK
    }
    RESPALDOS {
        uuid id PK
        uuid usuario_id FK
        varchar nombre
        timestamptz creado_en
    }
```


**Vista por dominio B — partituras y coreografía**

```mermaid
erDiagram
    BANDAS ||--o{ COMPOSICIONES : edita
    BANDAS ||--o{ COREOGRAFIAS : monta
    USUARIOS ||--o{ COMPOSICIONES : compone
    USUARIOS ||--o{ COREOGRAFIAS : autoriza
    USUARIOS ||--o{ ARCHIVOS_PARTITURA_IO : registra
    INSTRUMENTOS_CATALOGO ||--o{ PENTAGRAMAS_COMPOSICION : define
    COMPOSICIONES ||--o{ PENTAGRAMAS_COMPOSICION : contiene
    COMPOSICIONES ||--o{ COMPASES_COMPOSICION : estructura
    COMPOSICIONES ||--o{ ARCHIVOS_PARTITURA_IO : exporta
    PENTAGRAMAS_COMPOSICION ||--o{ NOTAS_EVENTOS : anota
    COREOGRAFIAS ||--o{ ESCENAS : divide
    COREOGRAFIAS ||--o{ TRAYECTORIAS : traza
    ESCENAS ||--o{ POSICIONES : ubica
    ESCENAS ||--o{ TRAYECTORIAS : origen
    ESTUDIANTES ||--o{ POSICIONES : ocupa

    COMPOSICIONES {
        uuid id PK
        uuid banda_id FK
        varchar titulo
        varchar indicacion_compas
        integer bpm
        integer anacrusa_pulsos
        uuid autor_id FK
    }
    PENTAGRAMAS_COMPOSICION {
        uuid id PK
        uuid composicion_id FK
        varchar instrumento_catalogo_id FK
        varchar clave
        integer semitonos_transposicion
    }
    COMPASES_COMPOSICION {
        uuid id PK
        uuid composicion_id FK
        integer numero
        varchar indicacion_compas
    }
    NOTAS_EVENTOS {
        uuid id PK
        uuid pentagrama_id FK
        integer compas
        numeric pulso_inicio
        varchar duracion
        integer midi_concierto
    }
    INSTRUMENTOS_CATALOGO {
        varchar id PK
        varchar nombre
        varchar familia
        varchar timbre
    }
    ARCHIVOS_PARTITURA_IO {
        uuid id PK
        uuid composicion_id FK
        varchar formato
        uuid usuario_id FK
    }
    COREOGRAFIAS {
        uuid id PK
        uuid banda_id FK
        varchar titulo
        integer bpm
        uuid autor_id FK
    }
    ESCENAS {
        uuid id PK
        uuid coreografia_id FK
        integer orden
        integer conteos
        varchar formacion
    }
    POSICIONES {
        uuid id PK
        uuid escena_id FK
        uuid estudiante_id FK
        numeric x
        numeric y
        numeric orientacion
    }
    TRAYECTORIAS {
        uuid id PK
        uuid coreografia_id FK
        uuid escena_origen_id FK
        uuid escena_destino_id FK
        varchar tipo
    }
    ESTUDIANTES {
        uuid id PK
        varchar nombres
    }
```


**Diagrama de componentes por módulos**

```mermaid
flowchart TB
    AUT(["AuthScreen"]) --> CTX
    subgraph PRES["CAPA DE PRESENTACIÓN — React 18.3 + TypeScript + Tailwind"]
        direction TB
        APP["App.tsx · layout · navegación · RBAC"]
        subgraph M1["Módulos estrella"]
            direction LR
            PAS["CreacionPartiturasModule"]
            COR["CoreografiasModule"]
        end
        subgraph M2["Gestión"]
            direction LR
            DAS["DashboardModule"]
            BAN["BandasModule"]
            EST["EstudiantesModule"]
            INS["InstrumentosModule"]
        end
        subgraph M3["Producción"]
            direction LR
            BIB["BibliotecaMusicalModule"]
            REP["RepertorioModule"]
            ENS["EnsayosModule"]
            EVE["EventosModule"]
        end
        subgraph M4["Administración"]
            direction LR
            INF["ReportesModule"]
            BKP["BackupsModule"]
            CFG["ConfiguracionModule"]
        end
        APP --> M1
        APP --> M2
        APP --> M3
        APP --> M4
    end

    subgraph DOM["CAPA DE DOMINIO — utilidades puras (sin React)"]
        direction LR
        MTE["musicTheoryEngine<br/>transposición · capacidad · 141 instrumentos"]
        FGN["formationGenerators<br/>formaciones · imagen · trayectorias"]
        SCP["scoreAudioPlayer<br/>síntesis de 16 timbres"]
        EXH["exportHelpers<br/>PDF · CSV · JSON · PNG"]
    end

    subgraph ESTD["CAPA DE ESTADO"]
        direction LR
        CTX["AppContext<br/>db · permisos · save* · notify"]
        TYP["types/index.ts<br/>contratos tipados"]
        SEM["initialDatabase<br/>initialCompositions"]
    end

    subgraph PER["CAPA DE PERSISTENCIA"]
        direction LR
        SAFE["safeStorage<br/>localStorage (offline)"]
        API["Middleware Vite<br/>/api/db · /health · /schema"]
        JSONF[("data/marching_band_db.json<br/>snapshot operativo")]
        SQL[("PostgreSQL / Supabase<br/>23 tablas · migraciones 001-002")]
    end

    PRES -->|"usa utilidades puras"| DOM
    PRES -->|"useApp()"| ESTD
    ESTD -->|"persiste"| PER
    API --> JSONF
    JSONF -.->|"misma forma"| SQL
    SAFE -.->|"modo archivo único"| JSONF
```


**Autenticación y Control de Acceso (RBAC) · casos de uso**

```mermaid
flowchart LR
    A1[["👤 Administrador"]]
    A2[["👤 Instructor"]]
    A3[["👤 Asistente"]]
    subgraph SIS["Módulo: Autenticación y RBAC"]
        direction TB
        U1(["Iniciar sesión"])
        U2(["Cerrar sesión"])
        U3(["Acceder con credencial demo"])
        U4(["Recuperar sesión activa"])
        U5(["Consultar permisos por rol"])
        U6(["Denegar acceso a módulos sin permiso"])
    end
    A1 --> U1
    A2 --> U1
    A3 --> U1
    A1 --> U5
    U1 -.->|include| U4
    U1 -.->|include| U5
    U5 -.->|extend| U6
    U3 -.->|extend| U1
    U2 -.->|extend| U1
```


**Autenticación y Control de Acceso (RBAC) · diagrama de secuencia**

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuario
    participant AS as AuthScreen
    participant CTX as AppContext
    participant DB as db.usuarios / db.roles
    participant LS as safeStorage
    participant APP as App.tsx (router RBAC)

    U->>AS: Ingresa correo y contraseña (o botón demo de un clic)
    AS->>CTX: login(email, password)
    CTX->>DB: Busca usuario activo por email
    DB-->>CTX: Usuario + rol_id
    alt Credenciales válidas
        CTX->>DB: Resuelve matriz de permisos del rol
        DB-->>CTX: RolePermissionMatrix
        CTX->>LS: Guarda SESSION_KEY + snapshot
        CTX-->>AS: currentUser + currentPermissions
        AS-->>APP: Redirige al Panel Principal
        APP-->>U: Menú filtrado por permisos
    else Credenciales inválidas
        CTX-->>AS: notify("Correo o contraseña incorrectos", "alerta")
        AS-->>U: Mensaje de error y foco en el formulario
    end
    Note over CTX,APP: Cada módulo hace guard: currentPermissions.<recurso> antes de escribir
```


**Panel Principal (Dashboard) · casos de uso**

```mermaid
flowchart LR
    A1[["👤 Administrador"]]
    A2[["👤 Instructor"]]
    subgraph SIS["Módulo: Panel Principal"]
        direction TB
        U1(["Ver indicadores generales"])
        U2(["Ver próximos ensayos y eventos"])
        U3(["Ver alertas de instrumentos"])
        U4(["Ir a un módulo desde el panel"])
        U5(["Cambiar de banda activa"])
    end
    A1 --> U1
    A1 --> U5
    A2 --> U1
    U1 -.->|include| U2
    U1 -.->|include| U3
    U4 -.->|extend| U1
```


**Panel Principal (Dashboard) · diagrama de secuencia**

```mermaid
sequenceDiagram
    autonumber
    actor U as Instructor
    participant UI as DashboardModule
    participant CTX as AppContext
    participant CAL as Cálculo de KPIs
    participant NAV as App.tsx

    U->>UI: Entra al Panel Principal
    UI->>CTX: Lee db completo + currentPermissions
    CTX-->>UI: Snapshot en memoria
    UI->>CAL: Cuenta bandas, estudiantes, instrumentos por estado
    CAL-->>UI: KPIs + alertas (mantenimiento, préstamos vencidos)
    UI->>CAL: Filtra ensayos y eventos con fecha >= hoy
    CAL-->>UI: Próximos 5 compromisos
    UI-->>U: Tarjetas, gráficos y listas de actividad
    U->>UI: Clic en "Creación de Partituras"
    UI->>NAV: setActiveModule("partituras")
    NAV-->>U: Abre el módulo estrella
```


**Gestión de Bandas · casos de uso**

```mermaid
flowchart LR
    A1[["👤 Administrador"]]
    A2[["👤 Instructor"]]
    subgraph SIS["Módulo: Gestión de Bandas"]
        direction TB
        U1(["Registrar banda"])
        U2(["Editar datos de la banda"])
        U3(["Asignar instructor responsable"])
        U4(["Ver ficha y plantilla de la banda"])
        U5(["Eliminar banda"])
    end
    A1 --> U1
    A1 --> U4
    A1 --> U5
    A2 --> U4
    U1 -.->|include| U3
    U2 -.->|extend| U1
```


**Gestión de Bandas · diagrama de secuencia**

```mermaid
sequenceDiagram
    autonumber
    actor U as Administrador
    participant UI as BandasModule
    participant CTX as AppContext
    participant VAL as Validación
    participant API as Middleware /api/db
    participant DISK as data/marching_band_db.json

    U->>UI: "Registrar banda"
    UI-->>U: Formulario (nombre, institución, ubicación, instructor)
    U->>UI: Envía datos
    UI->>VAL: Verifica campos obligatorios y nombre duplicado
    VAL-->>UI: OK
    UI->>CTX: persistDatabase({...db, bandas:[...bandas, nueva]})
    CTX->>API: POST /api/db
    API->>DISK: Escritura del snapshot completo
    DISK-->>API: OK
    API-->>CTX: 200
    CTX-->>UI: notify("Banda registrada", "exito")
    UI-->>U: Tabla actualizada + toast
    U->>UI: Selecciona la banda activa en la barra superior
    UI->>CTX: setBandaActiva(id) → filtra todos los módulos
```


**Estudiantes · casos de uso**

```mermaid
flowchart LR
    A1[["👤 Instructor"]]
    A2[["👤 Asistente"]]
    subgraph SIS["Módulo: Estudiantes"]
        direction TB
        U1(["Registrar estudiante"])
        U2(["Editar ficha del estudiante"])
        U3(["Buscar y filtrar integrantes"])
        U4(["Asignar instrumento y sección"])
        U5(["Dar de baja / reactivar"])
        U6(["Exportar padrón"])
    end
    A1 --> U1
    A1 --> U2
    A1 --> U4
    A1 --> U5
    A1 --> U6
    A2 --> U3
    U2 -.->|include| U3
    U1 -.->|include| U4
```


**Estudiantes · diagrama de secuencia**

```mermaid
sequenceDiagram
    autonumber
    actor U as Instructor
    participant UI as EstudiantesModule
    participant CTX as AppContext
    participant VAL as Validación
    participant API as Middleware /api/db

    U->>UI: Abre el padrón de estudiantes
    UI->>CTX: db.estudiantes + bandaActiva
    CTX-->>UI: Lista filtrada
    U->>UI: Busca o filtra por sección / instrumento
    UI-->>U: Resultados en tabla
    U->>UI: "Nuevo estudiante" → completa ficha
    UI->>VAL: Valida obligatorios, edad y correo
    VAL-->>UI: OK
    UI->>CTX: saveEstudiante(nuevo)
    CTX->>API: POST /api/db (snapshot)
    API-->>CTX: 200 OK
    CTX-->>UI: notify("Estudiante registrado", "exito")
    UI-->>U: Fila resaltada en la tabla
```


**Control de Instrumentos y Préstamos · casos de uso**

```mermaid
flowchart LR
    A1[["👤 Instructor"]]
    A2[["👤 Asistente"]]
    subgraph SIS["Módulo: Control de Instrumentos"]
        direction TB
        U1(["Registrar instrumento"])
        U2(["Prestar instrumento"])
        U3(["Registrar devolución"])
        U4(["Cambiar estado / mantenimiento"])
        U5(["Consultar historial de asignaciones"])
        U6(["Ver inventario por estado"])
    end
    A1 --> U1
    A1 --> U2
    A1 --> U3
    A1 --> U4
    A1 --> U5
    A2 --> U6
    U2 -.->|include| U6
    U3 -.->|extend| U2
```


**Control de Instrumentos y Préstamos · diagrama de secuencia**

```mermaid
sequenceDiagram
    autonumber
    actor U as Instructor
    participant UI as InstrumentosModule
    participant CTX as AppContext
    participant INV as db.instrumentos
    participant ASG as db.asignaciones
    participant API as Middleware /api/db

    U->>UI: "Registrar instrumento"
    UI->>CTX: Guarda nueva ficha de inventario
    CTX->>API: POST /api/db
    API-->>CTX: OK
    U->>UI: "Prestar" instrumento a un estudiante
    UI->>INV: Verifica estado = Disponible
    INV-->>UI: Disponible
    UI->>CTX: saveAsignacion({instrumento, estudiante, fecha})
    CTX->>ASG: Inserta asignación activa
    CTX->>INV: Cambia estado a "Prestado"
    CTX->>API: POST /api/db
    API-->>CTX: OK
    CTX-->>UI: notify("Préstamo registrado", "exito")
    U->>UI: "Devolver" instrumento
    UI->>CTX: Cierra asignación + estado "Disponible"
    Note over CTX,API: Si el equipo vuelve dañado, el estado pasa a "En Taller" y se conserva el historial
```


**Biblioteca Musical · casos de uso**

```mermaid
flowchart LR
    A1[["👤 Instructor"]]
    A2[["👤 Asistente"]]
    subgraph SIS["Módulo: Biblioteca Musical"]
        direction TB
        U1(["Registrar obra o partitura"])
        U2(["Buscar por título, autor o género"])
        U3(["Filtrar por dificultad"])
        U4(["Adjuntar audio o PDF"])
        U5(["Exportar catálogo"])
        U6(["Eliminar obra"])
    end
    A1 --> U1
    A1 --> U4
    A1 --> U6
    A2 --> U2
    A2 --> U3
    U5 -.->|extend| U2
```


**Biblioteca Musical · diagrama de secuencia**

```mermaid
sequenceDiagram
    autonumber
    actor U as Instructor
    participant UI as BibliotecaMusicalModule
    participant CTX as AppContext
    participant EXP as exportHelpers
    participant API as Middleware /api/db

    U->>UI: Abre la biblioteca
    UI->>CTX: db.archivosMusicales
    CTX-->>UI: Catálogo de obras
    U->>UI: "Subir obra" (título, compositor, género, dificultad, archivo)
    UI->>CTX: saveArchivoMusical(nuevo)
    CTX->>API: POST /api/db
    API-->>CTX: OK
    U->>UI: Filtra por género / dificultad
    UI-->>U: Resultados
    U->>UI: "Exportar catálogo"
    UI->>EXP: exportToCSV / exportToJSON
    EXP-->>U: Descarga del archivo
    Note over UI,CTX: La obra queda disponible para Repertorio y para vincularse en Coreografías
```


**Planificación Musical (Repertorio) · casos de uso**

```mermaid
flowchart LR
    A1[["👤 Instructor"]]
    A2[["👤 Administrador"]]
    subgraph SIS["Módulo: Planificación Musical"]
        direction TB
        U1(["Crear repertorio"])
        U2(["Vincular obra de la biblioteca"])
        U3(["Vincular coreografía"])
        U4(["Asignar evento"])
        U5(["Reordenar el programa"])
        U6(["Ver duración total"])
    end
    A1 --> U1
    A1 --> U5
    A2 --> U1
    U1 -.->|include| U2
    U1 -.->|include| U3
    U1 -.->|extend| U4
    U6 -.->|extend| U1
```


**Planificación Musical (Repertorio) · diagrama de secuencia**

```mermaid
sequenceDiagram
    autonumber
    actor U as Instructor
    participant UI as RepertorioModule
    participant BIB as Biblioteca (archivosMusicales)
    participant COR as Coreografías
    participant CTX as AppContext
    participant API as Middleware /api/db

    U->>UI: "Nuevo repertorio"
    UI->>BIB: Solicita obras disponibles
    BIB-->>UI: Lista de archivos musicales
    UI->>COR: Solicita coreografías montadas
    COR-->>UI: Lista de coreografías
    U->>UI: Elige obra + coreografía + evento y define el orden
    UI->>UI: Calcula duración total del programa
    UI->>CTX: saveRepertorio(nuevo)
    CTX->>API: POST /api/db
    API-->>CTX: OK
    CTX-->>UI: notify("Repertorio guardado", "exito")
    UI-->>U: Programa con orden, duración y evento asignado
```


**Ensayos y Asistencia · casos de uso**

```mermaid
flowchart LR
    A1[["👤 Instructor"]]
    A2[["👤 Asistente"]]
    subgraph SIS["Módulo: Ensayos y Asistencia"]
        direction TB
        U1(["Programar ensayo"])
        U2(["Editar o cancelar ensayo"])
        U3(["Tomar asistencia"])
        U4(["Registrar justificación"])
        U5(["Ver porcentaje de asistencia"])
        U6(["Exportar planilla"])
    end
    A1 --> U1
    A1 --> U2
    A1 --> U3
    A2 --> U3
    A2 --> U4
    A1 --> U5
    A1 --> U6
    U3 -.->|include| U4
    U5 -.->|extend| U3
```


**Ensayos y Asistencia · diagrama de secuencia**

```mermaid
sequenceDiagram
    autonumber
    actor U as Instructor
    participant UI as EnsayosModule
    participant CTX as AppContext
    participant EST as db.estudiantes
    participant ASI as db.asistencias
    participant API as Middleware /api/db

    U->>UI: "Programar ensayo" (fecha, hora, lugar, objetivo)
    UI->>CTX: saveEnsayo(nuevo)
    CTX->>API: POST /api/db
    API-->>CTX: OK
    UI-->>U: Ensayo en la agenda
    U->>UI: Abre la hoja de asistencia del ensayo
    UI->>EST: Lista de estudiantes activos de la banda
    EST-->>UI: Plantilla
    U->>UI: Marca estado por integrante
    UI->>CTX: saveAsistencias(ensayoId, registros)
    CTX->>ASI: Inserta/actualiza registros
    CTX->>API: POST /api/db
    API-->>CTX: OK
    UI->>UI: Calcula % de asistencia del ensayo
    UI-->>U: Resumen + total de faltas
```


**Presentaciones y Eventos · casos de uso**

```mermaid
flowchart LR
    A1[["👤 Instructor"]]
    A2[["👤 Asistente"]]
    subgraph SIS["Módulo: Presentaciones y Eventos"]
        direction TB
        U1(["Registrar evento"])
        U2(["Asociar repertorio"])
        U3(["Editar / cancelar evento"])
        U4(["Consultar agenda"])
        U5(["Marcar evento como realizado"])
    end
    A1 --> U1
    A1 --> U2
    A1 --> U3
    A1 --> U5
    A2 --> U4
    U2 -.->|extend| U1
```


**Presentaciones y Eventos · diagrama de secuencia**

```mermaid
sequenceDiagram
    autonumber
    actor U as Instructor
    participant UI as EventosModule
    participant CTX as AppContext
    participant REP as Repertorio
    participant API as Middleware /api/db

    U->>UI: "Nuevo evento"
    UI-->>U: Formulario (nombre, tipo, fecha, hora, lugar)
    U->>UI: Confirma
    UI->>CTX: saveEvento(nuevo)
    CTX->>API: POST /api/db
    API-->>CTX: OK
    U->>UI: Asocia repertorio al evento
    UI->>REP: Obras del programa
    REP-->>UI: Lista + duración
    UI->>CTX: saveEvento({...evento, repertorioId})
    CTX->>API: POST /api/db
    API-->>CTX: OK
    UI-->>U: Evento en la agenda con programa asignado
```


**Creación de Partituras (módulo estrella) · casos de uso**

```mermaid
flowchart LR
    A1[["👤 Instructor"]]
    A2[["👤 Administrador"]]
    subgraph SIS["Módulo: Creación de Partituras"]
        direction TB
        U1(["Crear composición"])
        U2(["Escribir notas con teclado o MIDI"])
        U3(["Cambiar figura y duración"])
        U4(["Configurar anacrusa y cifra de compás"])
        U5(["Añadir instrumentos y transponer"])
        U6(["Reproducir la partitura"])
        U7(["Exportar PDF, MIDI, MusicXML, PNG"])
        U8(["Ver particella por instrumento"])
    end
    A1 --> U1
    A1 --> U2
    A1 --> U3
    A1 --> U5
    A1 --> U6
    A1 --> U7
    A2 --> U1
    A1 --> U8
    U2 -.->|include| U4
    U3 -.->|extend| U2
    U6 -.->|include| U5
    U7 -.->|extend| U1
```


**Creación de Partituras (módulo estrella) · diagrama de secuencia**

```mermaid
sequenceDiagram
    autonumber
    actor U as Instructor
    participant UI as CreacionPartiturasModule
    participant TE as musicTheoryEngine
    participant KB as Manejador de teclado/MIDI
    participant SCP as scoreAudioPlayer
    participant EX as exportHelpers
    participant CTX as AppContext

    U->>UI: Abre el editor (pantalla completa)
    UI->>CTX: Carga composición activa (compases, pentagramas, notas)
    U->>UI: Selecciona compás y figura (o teclea A-S-D-F...)
    UI->>KB: Traduce tecla → acción (nota, figura, octava)
    KB->>TE: Calcula capacidad del compás y hueco libre
    TE-->>KB: Pulsos usados / disponibles (anacrusa incluida)
    alt Cabe la figura
        KB->>UI: Inserta nota (o auto-ajusta a la figura mayor que quepa)
    else Compás lleno
        KB-->>U: notify("Compás completo", "alerta")
    end
    UI->>CTX: commitCompositionChange(autoguardado)
    U->>UI: "Reproducir partitura"
    UI->>SCP: playComposition(comp, {bpm, solo/mute})
    SCP->>TE: Transpone y calcula frecuencias MIDI por pentagrama
    SCP-->>U: Audio sintetizado por timbre + cursor de compás
    U->>UI: "Exportar"
    UI->>EX: exportPDF / exportMIDI / exportMusicXML / exportPNG
    EX-->>U: Archivo descargado
```


**Estudio de Coreografías (módulo estrella) · casos de uso**

```mermaid
flowchart LR
    A1[["👤 Instructor"]]
    A2[["👤 Asistente"]]
    subgraph SIS["Módulo: Estudio de Coreografías"]
        direction TB
        U1(["Crear coreografía"])
        U2(["Aplicar formación geométrica"])
        U3(["Escanear formación desde imagen"])
        U4(["Dibujar forma libre"])
        U5(["Arrastrar integrantes"])
        U6(["Vincular música y generar escenas"])
        U7(["Reproducir simulador 2D"])
        U8(["Exportar PNG, PDF, JSON, CSV"])
    end
    A1 --> U1
    A1 --> U2
    A1 --> U3
    A1 --> U4
    A1 --> U5
    A1 --> U6
    A1 --> U7
    A1 --> U8
    A2 --> U7
    U3 -.->|extend| U2
    U4 -.->|extend| U2
    U6 -.->|include| U2
    U7 -.->|include| U6
```


**Estudio de Coreografías (módulo estrella) · diagrama de secuencia**

```mermaid
sequenceDiagram
    autonumber
    actor U as Instructor
    participant UI as CoreografiasModule
    participant FG as formationGenerators
    participant SCP as scoreAudioPlayer
    participant CTX as AppContext

    U->>UI: Selecciona o crea una coreografía
    U->>UI: Elige formación (línea, círculo, estrella, letra...)
    UI->>FG: applyFormationToPositions(posiciones, tipo, filtro)
    FG-->>UI: Nuevas coordenadas (x, y) por integrante
    alt Formación desde imagen
        U->>UI: Sube foto/escudo al escáner
        UI->>FG: extractFormationFromImageData(canvas, umbral, count)
        FG-->>UI: Puntos distribuidos sobre la silueta
    else Forma libre
        U->>UI: Marca puntos en el lienzo
        UI->>FG: distributeAlongCustomPoints(puntos, integrantes)
        FG-->>UI: Reparto por longitud de arco
    end
    U->>UI: Ajusta integrantes arrastrando (imán 8-a-5)
    UI->>FG: calculateMovementMetrics(origen, destino)
    FG-->>UI: Pasos, tiempo y dirección
    U->>UI: Vincula obra musical y "Coreografiar"
    UI->>FG: Genera escenas por conteos sincronizadas a los compases
    U->>UI: "Play" del simulador
    UI->>SCP: playComposition(obra vinculada)
    SCP-->>U: Música + animación interpolada escena a escena
    UI->>CTX: saveCoreografia(workingCor)
```


**Reportes (PDF / Excel) · casos de uso**

```mermaid
flowchart LR
    A1[["👤 Administrador"]]
    A2[["👤 Instructor"]]
    subgraph SIS["Módulo: Reportes"]
        direction TB
        U1(["Elegir tipo de reporte"])
        U2(["Filtrar por banda y fechas"])
        U3(["Exportar a PDF"])
        U4(["Exportar a Excel / CSV"])
        U5(["Imprimir reporte"])
    end
    A1 --> U1
    A2 --> U1
    U1 -.->|include| U2
    U3 -.->|extend| U1
    U4 -.->|extend| U1
    U5 -.->|extend| U3
```


**Reportes (PDF / Excel) · diagrama de secuencia**

```mermaid
sequenceDiagram
    autonumber
    actor U as Administrador
    participant UI as ReportesModule
    participant CTX as AppContext
    participant EX as exportHelpers
    participant BR as Navegador (Blob / print)

    U->>UI: Elige tipo de reporte y rango de fechas
    UI->>CTX: Lee colecciones necesarias
    CTX-->>UI: Datos filtrados por banda
    UI->>UI: Arma tabla y encabezado institucional
    alt Exportar Excel/CSV
        UI->>EX: exportToExcelCSV(filas, columnas)
        EX->>BR: Crea Blob y descarga .csv
    else Exportar PDF
        UI->>BR: Abre vista imprimible (window.print)
        BR-->>U: Guardar como PDF
    end
    BR-->>U: Documento descargado
    UI->>CTX: notify("Reporte generado", "exito")
```


**Backups y Base de Datos · casos de uso**

```mermaid
flowchart LR
    A1[["👤 Administrador"]]
    subgraph SIS["Módulo: Backups y Base de Datos"]
        direction TB
        U1(["Crear respaldo JSON"])
        U2(["Restaurar respaldo"])
        U3(["Ver historial de respaldos"])
        U4(["Verificar salud del almacenamiento"])
        U5(["Consultar esquema SQL"])
        U6(["Reiniciar a datos semilla"])
    end
    A1 --> U1
    A1 --> U2
    A1 --> U3
    A1 --> U4
    A1 --> U5
    A1 --> U6
    U2 -.->|include| U3
```


**Backups y Base de Datos · diagrama de secuencia**

```mermaid
sequenceDiagram
    autonumber
    actor U as Administrador
    participant UI as BackupsModule
    participant CTX as AppContext
    participant API as Middleware Vite
    participant DISK as data/marching_band_db.json

    U->>UI: "Crear respaldo"
    UI->>CTX: Snapshot actual de db
    CTX-->>UI: JSON completo
    UI->>UI: Descarga marchcore-backup-AAAA-MM-DD.json
    UI->>CTX: saveRespaldo({nombre, fecha, usuario})
    U->>UI: "Restaurar respaldo"
    UI->>UI: Lee archivo y valida estructura (bandas, usuarios)
    alt Estructura válida
        UI->>CTX: reemplaza db y persiste
        CTX->>API: POST /api/db
        API->>DISK: Escribe snapshot
        UI-->>U: notify("Base restaurada", "exito")
    else Archivo inválido
        UI-->>U: notify("El archivo no es un respaldo válido", "alerta")
    end
    U->>UI: "Verificar estado"
    UI->>API: GET /api/health y /api/schema
    API-->>UI: Estado del disco + DDL de 23 tablas
```


**Configuración y Roles · casos de uso**

```mermaid
flowchart LR
    A1[["👤 Administrador"]]
    subgraph SIS["Módulo: Configuración y Roles"]
        direction TB
        U1(["Editar matriz de permisos"])
        U2(["Crear / editar rol"])
        U3(["Configurar datos institucionales"])
        U4(["Cambiar preferencias de interfaz"])
        U5(["Gestionar usuarios y credenciales"])
    end
    A1 --> U1
    A1 --> U2
    A1 --> U3
    A1 --> U4
    A1 --> U5
    U1 -.->|include| U2
    U2 -.->|extend| U5
```


**Configuración y Roles · diagrama de secuencia**

```mermaid
sequenceDiagram
    autonumber
    actor U as Administrador
    participant UI as ConfiguracionModule
    participant RBAC as RolePermissionMatrix
    participant CTX as AppContext
    participant API as Middleware /api/db

    U->>UI: Abre "Roles y permisos"
    UI->>CTX: db.roles + matriz actual
    U->>UI: Activa/desactiva permisos de un rol
    UI->>RBAC: Actualiza la matriz del rol
    UI->>CTX: saveRol(rolActualizado)
    CTX->>API: POST /api/db
    API-->>CTX: OK
    CTX-->>UI: currentPermissions recalculados si es el rol propio
    UI-->>U: notify("Permisos actualizados", "exito")
    Note over CTX,API: Un módulo sin permiso de escritura se muestra en solo lectura
    U->>UI: Edita datos institucionales / preferencias
    UI->>CTX: saveConfiguracion(cambios)
```


## 6.3 Glosario

**RBAC:** control de acceso basado en roles (Administrador, Instructor, Asistente).

**Anacrusa:** compás inicial incompleto (pickup) con menos pulsos que la cifra de compás.

**Particella:** parte individual de un instrumento extraída de la partitura general.

**8-a-5:** relación de paso usada en drill: 8 pasos para recorrer 5 yardas.

**Hash:** línea de referencia del campo (hash trasero de 35 yardas y delantero de 65).

**Timbre:** perfil de síntesis que distingue el sonido de cada instrumento en el motor de audio.

**Snapshot:** copia completa del estado (JSON) que se persiste en el middleware y en los respaldos.
