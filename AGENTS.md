# AGENTS.md — Guía para agentes de IA (Antigravity / Cursor / Claude Code)

Este repositorio es **MARCHCORE**, una aplicación real y funcional en español para la gestión de
bandas de guerra y marching bands estudiantiles. Contiene dos módulos estrella: **Creación de
Partituras** (editor de partituras) y **Estudio de Coreografías** (drill + simulador 2D).

## 1. Comandos

```bash
npm install            # instalar dependencias
npm run dev            # http://localhost:3000  (Vite, host 0.0.0.0)
npm run build          # tsc -b && vite build  → dist/
node work/make_single_file.mjs   # regenera marchcore.html (ejecutable de un solo archivo)
```

Verificación mínima antes de dar algo por terminado:

```bash
npx tsc -b --pretty false        # debe dar 0 errores
npm run build                    # debe compilar sin errores
node work/make_single_file.mjs   # debe regenerar marchcore.html
```

## 2. Reglas del proyecto (invariantes — NO romper)

1. **No reconstruir desde cero**: se extiende el proyecto existente. No romper login, dashboard ni
   los módulos ya operativos.
2. **Interfaz 100 % en español**. Paleta navy/blanco/gris + celeste (`tailwind.config.js`).
3. Es una app **funcional con persistencia real**, no un mockup: nada de datos falsos en memoria
   sin guardado.
4. **Regla de oro**: no tocar `src/store/AppContext.tsx` ni `vite.config.ts` sin volver a compilar y
   probar un arranque limpio (`rm -rf node_modules/.vite && npm run dev`).
5. Después de **cualquier** cambio en `src/` hay que regenerar el entregable
   `marchcore.html` (ver comando arriba). El script escapa `</script>` automáticamente.
6. Las **migraciones SQL** (`supabase/migrations/001`, `002`) son el esquema canónico de producción
   (23 tablas). El archivo `data/marching_band_db.json` es el snapshot operativo de desarrollo y
   **debe conservar la misma forma** que el esquema.
7. El audio **no** puede depender de archivos externos: la app debe funcionar desde `file://`.
   Todo el sonido es síntesis en `src/utils/scoreAudioPlayer.ts`.

## 3. Mapa del código

| Ruta | Qué contiene |
|---|---|
| `src/App.tsx` | Layout, navegación y guardas de RBAC. |
| `src/store/AppContext.tsx` | Estado global: `db`, `currentPermissions`, `saveX()`, `notify()`, persistencia (`safeStorage` + `/api/db`). |
| `src/types/index.ts` | Todos los contratos TypeScript (incluye `ModuleKey`). |
| `src/components/*.tsx` | Un componente por módulo (14 módulos + `AuthScreen`). |
| `src/utils/musicTheoryEngine.ts` | Transposición, claves, capacidad de compás, catálogo de 141 instrumentos. |
| `src/utils/scoreAudioPlayer.ts` | Motor de síntesis con 16 perfiles tímbricos. |
| `src/utils/formationGenerators.ts` | Formaciones, escaneo de imagen, distribución libre, métricas 8-a-5. |
| `src/utils/exportHelpers.ts` | Exportación PDF/CSV/JSON/PNG/MIDI/MusicXML. |
| `src/data/initialDatabase.ts` | Datos semilla (3 bandas, 24 estudiantes, 16 instrumentos…). |
| `src/data/initialCompositions.ts` | Composiciones de ejemplo. |
| `supabase/migrations/*.sql` | Esquema canónico (23 tablas + RLS). |
| `work/` | Scripts de build/verificación: `make_single_file.mjs`, `render_diagramas.mjs`, `build_informe.py`, `build_pdf.mjs`, pruebas Playwright (`smoke.mjs`, `test_*.mjs`). |
| `docs/img/` | Los 32 diagramas del informe (SVG + PNG 2×). |
| `INFORME_DIAGRAMAS_MARCHCORE.*` | Informe UML/ER en PDF, DOCX, HTML y Markdown. |

## 4. Credenciales demo

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | admin@marchband.com | admin123 |
| Instructor | instructor@marchband.com | maestro123 |
| Asistente | asistente@marchband.com | asistente123 |

## 5. Cómo probar cambios

- Pruebas de humo con Playwright ya escritas en `work/` (`node work/smoke.mjs`,
  `node work/test_partituras.mjs`, `node work/test_coreo.mjs`). Requieren `npx playwright install chromium`.
- Para reiniciar los datos de demo: borrar `data/marching_band_db.json` y recargar la app
  (se vuelve a sembrar desde `src/data/`).

## 6. Pendientes conocidos

- Code-splitting (`manualChunks`) para bajar el bundle (~680 KB).
- Tests unitarios de `musicTheoryEngine` (transposición/capacidad) y `formationGenerators`.
- Formateo global con Prettier (quedan restos cosméticos de la extracción original del PDF).
- Diagramas de clases y de estados (complementan el informe actual).
