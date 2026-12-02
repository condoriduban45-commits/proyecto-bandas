# MARCHCORE · Band Management System

**MÚSICA · DISCIPLINA · UNIDAD** — Sistema integral en español para instructores de bandas de guerra y marching bands estudiantiles.

- **Versión:** 2.5.0 (motor de partituras + coreografías desde imagen y música + informe de diagramas)
- **Estado:** operativo — compila (`tsc` + `vite`), arranca, navega los 14 módulos y persiste datos.
- **Idioma:** interfaz 100 % en español · paleta azul navy + celeste/eléctrico + blanco.

---

## 1. Arranque rápido (Frontend + Backend + Neon PostgreSQL)

```bash
# 1. Configurar variables de entorno (copiar .env.example a .env y server/.env)
cp .env.example .env
cp .env.example server/.env
# Edita .env y server/.env con tus cadenas DATABASE_URL / DIRECT_URL de Neon y JWT_SECRET

# 2. Instalar dependencias (frontend y backend)
npm install
npm --prefix server install

# 3. Generar Prisma Client, aplicar migraciones en Neon y sembrar datos iniciales
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed

# 4. Iniciar backend (puerto 4000) y frontend (puerto 3000) en dos terminales
npm run dev:server   # http://localhost:4000/api/v1
npm run dev          # http://localhost:3000  (proxy /api/v1 → localhost:4000)

# Build de producción
npm run build:server
npm run build        # tsc -b + vite build  → dist/
```

**Credenciales demo (sembradas con hash `bcrypt` en Neon)**

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@marchingband.edu` | `Admin2026!` |
| Instructor | `instructor@marchingband.edu` | `Band2026!` |
| Asistente | `asistente@marchingband.edu` | `Asist2026!` |

También hay botones de acceso demo de un clic en la pantalla de login cuando `VITE_ENABLE_DEMO_AUTH="true"`.

**Entregables de un solo archivo**

| Archivo | Qué es |
|---|---|
| `marchcore.html` | Ejecutable autocontenido (bundle minificado). Abre con doble clic; sin servidor usa `localStorage`. |
| `marchcore-codigo-html.html` | Misma app con el bundle **sin minificar** (~1,18 MB), legible. |
| `CODIGO_FUENTE_PROYECTO.txt` | Código fuente concatenado de los archivos originales. |

Regenerar el ejecutable después de cada cambio en `src/`:

```bash
npm run build && node work/make_single_file.mjs
```

---

## 2. Stack

- **Frontend:** React 18.3 · TypeScript 5.6 (`tsc -b` estricto) · Vite 6.0 · Tailwind 3.4 + PostCSS · `lucide-react` · Web Audio API · Canvas 2D · SVG.
- **Backend:** Node.js · Express 4 · TypeScript · Prisma ORM 6 · PostgreSQL (Neon) · Zod · `bcrypt` · JWT (`jsonwebtoken`) · Multer 2.

Sin router externo: router propio con `useState<ModuleKey>` en `App.tsx`.

### Persistencia

- **Producción / Desarrollo con Neon:** API REST en `server/` (`/api/v1/*`) conectada a **PostgreSQL en Neon** mediante Prisma ORM (`server/prisma/schema.prisma`). Las contraseñas se cifran con `bcrypt`, la sesión usa `JWT` y las rutas validan permisos RBAC por rol.
- **Fallback offline (`file://`):** `safeStorage` (`localStorage`) + middleware opcional `/api/db` de `vite.config.ts` cuando el backend Express no está ejecutándose.
- **Esquemas SQL de referencia:** `supabase/migrations/001_*.sql` y `002_*.sql` (referencia histórica) y `server/prisma/migrations/` (migraciones activas de Prisma).

---

## 3. Estructura

```
/home/user
├── src/
│   ├── main.tsx                  entry React
│   ├── App.tsx                   shell: sidebar, filtro por banda, RBAC, router de 14 módulos
│   ├── index.css                 Tailwind + utilidades
│   ├── types/index.ts            contratos de dominio (DatabaseState, ModuleKey, RBAC…)
│   ├── store/AppContext.tsx      auth, RBAC, CRUD, sync /api/db, safeStorage
│   ├── utils/
│   │   ├── formationGenerators.ts  formaciones matemáticas + calculadora 8-a-5 + trayectorias
│   │   ├── audioEngine.ts          sintetizador de biblioteca + metrónomo
│   │   ├── musicTheoryEngine.ts  ★ catálogo de instrumentos, transposición, MIDI, MusicXML
│   │   ├── scoreAudioPlayer.ts   ★ reproductor polifónico (16 timbres), solo/mute, tempo
│   │   └── exportHelpers.ts        Excel/CSV, JSON, PDF imprimible, PNG
│   ├── data/                     INITIAL_DATABASE + INITIAL_COMPOSICIONES (semillas)
│   └── components/               14 módulos UI (los grandes: Partituras ≈3.100 líneas, Coreografías ≈2.000)
├── supabase/migrations/          001 + 002 (23 tablas)
├── data/marching_band_db.json    snapshot de trabajo (auto-creado)
├── dist/                         build de producción
├── work/                         utilidades de la restauración y smoke tests
└── shots/                        capturas de verificación
```

### Módulos

Panel Principal · Estudio de Coreografías (DRILL) · Creación de Partituras (SCORE) · Gestión de Bandas ·
Estudiantes · Control de Instrumentos · Biblioteca Musical · Planificación Musical (repertorio) ·
Ensayos y Asistencia · Presentaciones y Eventos · Reportes (PDF/Excel) · Backups y Base de Datos ·
Configuración y Roles · Autenticación.

**Módulos estrella**

- **Creación de Partituras (v2.5):** lienzo SVG con claves Sol/Fa/Do/Percusión, 7 figuras + silencios,
  alteraciones, puntillo, ligadura, tresillo, barras y casillas, navegación D.C./D.S./Coda/Fine,
  dinámicas pp–fff, articulaciones, armaduras −7…+6 y **8 indicaciones de compás**; **transposición real**
  concierto ↔ escrita por instrumento; partitura general ↔ particellas; deshacer/rehacer; exportación
  **PDF, MIDI binario multipista, MusicXML 4.0, PNG y JSON**. Incluye ahora:

  | Función | Cómo funciona |
  |---|---|
  | **Duración de notas** | Inspector con tira de 7 figuras, botones **Alargar / Acortar**, lectura exacta de la duración y reempaquetado automático del compás (`reflowMeasure`). |
  | **Capacidad real por compás** | Entrada de notas consciente del espacio libre: en 4/4 una redonda llena el compás y el sistema lo avisa; en 2/4, 3/4, 6/8, 9/8… la capacidad se recalcula sola. La figura se auto-ajusta a la mayor que quepa (conmutable). |
  | **Anacrusa (compases de pickup)** | Presets 0 · ½ · 1 · 1½ · 2 · 3 pulsos o valor libre, + rejilla de **ocupación de cada compás** (verde = lleno, rojo = desborde) y etiqueta `usado/capacidad` en el pentagrama. |
  | **Entrada por teclado** | Cualquier teclado físico: Do–Si en `A S D F G H J`, ♯ `Q` / ♭ `W` / ♮ `E`, octava ↑↓, figuras `1–7`, puntillo `.`, ligadura `L`, tresillo `T`, silencio `R`, borrar `Supr`, cambiar compás `RePág`/`AvPág`, `Ctrl+Z` / `Ctrl+Shift+Z`. **Mapa de teclas reconfigurable** («Configurar mi teclado», guardado en `localStorage`) y soporte **Web MIDI** para teclados musicales. |
  | **Pantalla completa** | El editor se abre como capa `fixed` a pantalla completa, ocultando el resto de la app; solo queda el botón **← Volver al menú** (y un botón *Salir* opcional). |
  | **Catálogo ampliado (141 instrumentos)** | Piano de concierto, cuerdas, órgano, instrumentos andinos (zampoña/siku, quena, charango), percusión sinfónica y de banda, etc. Buscador + filtro por familia dentro del panel *Instrumentos*. |
  | **Audio realista** | Motor de síntesis propio por timbre (`scoreAudioPlayer`, 16 perfiles: brass_high/low, woodwind_reed/flute, panpipe, strings, piano, plucked, organ, mallet, snare, bass_drum, timpani, cymbals, triangle, tenor_drum) con envolventes, formantes, vibrato, ruido y micro-afinación. No depende de archivos de audio externos (funciona desde `file://`). |

- **Estudio de Coreografías (v2.5):** campo 100 yd con yardas y hash, formaciones matemáticas (línea,
  diagonal, círculo, semicírculo, cuadrado, bloque, flecha/cuña, rombo, estrella, espiral, forma de letra),
  calculadora de pasos 8-a-5, arrastre de integrantes, trayectorias por escena, simulador 2D animado,
  inspector de movimiento, exportación PNG / PDF / JSON / CSV de coordenadas. Añadido en esta versión:

  | Función | Cómo funciona |
  |---|---|
  | **Personitas en el campo** | Los puntos se sustituyen por **figuras humanas** (cabeza, torso, brazos, piernas e instrumento) que rotan según la orientación del integrante. Botón **Personitas** para alternar con el modo punto clásico. |
  | **Escanear imagen → formación** | «Escanear imagen» abre un escáner: subes una foto, escudo, dibujo o silueta; se procesa en un `canvas` (umbral + inversión configurables) y se reparten los integrantes sobre la forma con muestreo *farthest point*. Previsualización y aplicación en un clic. |
  | **Forma libre** | Modal con lienzo 100×100: marcas puntos y los integrantes se distribuyen a lo largo del recorrido (`distributeAlongCustomPoints`). Sirve para corazones, iniciales, flechas o cualquier trazado. |
  | **Música vinculada** | Selector de la obra (composiciones del módulo Partituras) en la barra y modal **Coreografiar**: muestra compases, cifra y duración, permite elegir **conteos por escena** (4/8/16/32) y **genera toda la secuencia de escenas** con formaciones rotativas sincronizadas a los compases. BPM y cifra se heredan de la obra. |
  | **Escuchar / sincronizar** | Botón de reproducción de la música vinculada y opción para que el **simulador arranque la música** al mismo tiempo que la animación. |

---

## 4. Cómo extender sin romper nada

1. **Nuevo módulo:** crear `src/components/XxxModule.tsx` → registrar `ModuleKey` en `types/index.ts`
   → añadir el ítem en `navItems` de `App.tsx` → exponer en el router → permiso en
   `RolePermissionMatrix` y en `permisosRoles` de `initialDatabase.ts`.
2. **Recompilar y regenerar** el ejecutable: `npm run build && node work/make_single_file.mjs`.
3. **Migraciones:** nuevo `003_*.sql` en `supabase/migrations/` + sinchear la copia embebida
   (`sqlSchemaText` en `BackupsModule.tsx`) y verificar `curl localhost:3000/api/schema`.
4. **Datos semilla:** `initialDatabase.ts` / `initialCompositions.ts`; borrar
   `data/marching_band_db.json` para forzar re-siembra.
5. **Regla de oro:** no tocar `AppContext.tsx` (sync + `safeStorage`) ni `vite.config.ts`
   (middleware) sin volver a compilar y probar un arranque limpio.

---

## 5. Verificación de la versión 2.5 (30-11-2026)

- `tsc -b`: **0 errores** · `vite build`: correcto (solo el aviso conocido de chunk > 500 KB).
- `marchcore.html` regenerado (676 KB) y probado en `file://` (fallback a `localStorage`).
- Pruebas Playwright ejecutadas sobre la app: login/RBAC, recorrido de módulos, entrada de notas por
  teclado (verificado que sólo caben 4 pulsos por compás 4/4 y que el 5.º intento se rechaza), cambio
  de duración con Alargar/Acortar, anacrusa persistida en la BD, pantalla completa, alta de
  Piano de Concierto y Zampoña desde el catálogo, escaneo de imagen (20 integrantes detectados en una
  silueta de prueba), forma libre y generación de escenas desde la música: **0 errores de página/consola**.

---

## 6. Nota sobre la restauración del proyecto (30-11-2026)

El proyecto se reconstruyó a partir de `MARCHCORE_DOCUMENTACION_COMPLETA_PARA_OTRA_IA.pdf`
(949 páginas: handoff + contexto de continuidad + 41 apéndices con el árbol de archivos).
El texto del PDF venía con líneas partidas por saltos de página y por ajuste a ~140 caracteres,
por lo que la reconstrucción se hizo con un extractor propio (`work/extract4.py`) que re-ensambla
las líneas partidas usando estado léxico (cadenas, corchetes, comentarios) y verifica contra el
tamaño original de cada archivo.

Resultado verificado:

- `tsc -b` con **0 errores** y `vite build` limpio (solo el aviso de chunk > 500 KB, ya conocido).
- Navegación por los 14 módulos sin errores de consola; login demo y RBAC operativos.
- Semillas cargadas: 3 bandas, 24 estudiantes, 16 instrumentos, 2 coreografías, 2 composiciones.
- Restaurados los 61 glifos que la capa de texto del PDF no conservó (claves 𝄞 𝄢 𝄡, figuras 𝅝 𝅗𝅥 𝅘𝅥𝅯,
  calderón 𝄐, segno 𝄋, silencio 𝄽 y los emoji de la interfaz).

**Artefactos cosméticos conocidos:** algunas líneas del código fuente quedaron unidas en una sola
línea (restos de los saltos de página del PDF) y la indentación de unos pocos bloques es irregular.
No afectan la compilación ni el comportamiento; se pueden normalizar con un formateador (Prettier)
cuando convenga.

---

## 7. Informe de diagramas (UML + modelo de datos)

Documentación solicitada para la presentación del sistema, generada desde diagramas **Mermaid** versionados en `work/diagramas.json` (32 diagramas):

| Archivo | Contenido |
|---|---|
| `INFORME_DIAGRAMAS_MARCHCORE.pdf` | Informe final, A4 horizontal, 95 páginas con numeración y encabezado. **Listo para entregar/imprimir.** |
| `INFORME_DIAGRAMAS_MARCHCORE.docx` | Misma versión editable en Word (figuras en páginas horizontales), base para exportar a PDF desde Word si se requiere. |
| `INFORME_DIAGRAMAS_MARCHCORE.md` | Fuente Markdown con los bloques ```mermaid``` de los 32 diagramas (portable a GitHub/Notion/pandoc). |
| `INFORME_DIAGRAMAS_MARCHCORE.html` | Versión autocontenida (SVG en línea) para abrir en el navegador. |
| `docs/img/*.svg` y `*.png` | Los 32 diagramas sueltos (2× para impresión), por si se necesitan en la presentación. |

Contenido del informe:

1. Introducción, alcance y convenciones de notación.
2. **Diagrama entidad-relación general** de las 23 tablas + dos vistas por dominio (seguridad/operación y partituras/coreografía) para lectura en detalle.
3. **Diagrama de componentes** agrupado por módulos y capas (presentación → dominio → estado → persistencia).
4. **Diagramas de secuencia y de casos de uso por módulo** (14 módulos: autenticación/RBAC, panel, bandas, estudiantes, instrumentos y préstamos, biblioteca, repertorio, ensayos y asistencia, eventos, partituras, coreografías, reportes, respaldos, configuración).
5. Matriz de trazabilidad módulo → requisitos (RF-01…RF-62) → tablas → utilidades de dominio.
6. Anexos: cómo regenerar los diagramas y glosario.

Regeneración:

```bash
node work/render_diagramas.mjs   # 32 diagramas → docs/img/*.png (2x) y *.svg
python3 work/build_informe.py    # → MD + HTML + DOCX
node work/build_pdf.mjs          # → PDF A4 horizontal
```

---

## 8. Pendientes sugeridos

1. ~~PDF de diagramas UML + entidad-relación~~ → **hecho** (ver sección 7).
2. Diagrama de **clases** y de **estados** (opcionales, complementan el informe actual).
3. Code-splitting (`manualChunks`) para bajar el bundle de ~680 KB.
4. Tests de humo de `musicTheoryEngine` (transposición y MIDI) y de `formationGenerators`.
5. Formateo global con Prettier para normalizar los artefactos de la extracción.
