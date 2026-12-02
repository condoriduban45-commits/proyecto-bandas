# Cómo abrir este proyecto en Antigravity (o VS Code / Cursor)

## 1. Requisitos

- **Node.js 20 o superior** (probado con Node 20.20) y npm.
- Git opcional. No hace falta base de datos: la app persiste sola en `data/marching_band_db.json`
  (y en `localStorage` si se abre el archivo único).

## 2. Abrir

1. Descomprime el ZIP y abre **la carpeta `MARCHCORE`** en Antigravity
   (`File → Open Folder…`). También puedes abrir `marchcore.code-workspace`.
2. En la terminal integrada:

```bash
npm install
npm run dev
```

3. Abre `http://localhost:3000` y entra con el botón de acceso demo o con:

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | admin@marchband.com | admin123 |
| Instructor | instructor@marchband.com | maestro123 |
| Asistente | asistente@marchband.com | asistente123 |

> El agente de IA encontrará las reglas del proyecto en **`AGENTS.md`** (léelo primero si vas a
> pedirle cambios: ahí están los invariantes que no debe romper).

## 3. Estructura

```
MARCHCORE/
├─ src/                     código de la aplicación (React + TS)
│  ├─ components/           14 módulos + pantalla de login
│  ├─ store/AppContext.tsx  estado global y persistencia
│  ├─ utils/                motor musical, audio, formaciones, exportación
│  └─ data/                 datos semilla
├─ supabase/migrations/     esquema SQL canónico (23 tablas)
├─ data/                    snapshot JSON operativo (base de datos local)
├─ docs/img/                los 32 diagramas del informe (SVG + PNG)
├─ work/                    scripts de build, verificación y generación del informe
├─ marchcore.html           ★ ejecutable autocontenido (doble clic)
├─ marchcore-codigo-html.html   misma app con el bundle sin minificar
├─ CODIGO_FUENTE_PROYECTO.txt   código fuente concatenado (para entregas)
├─ INFORME_DIAGRAMAS_MARCHCORE.pdf / .docx / .html / .md   informe UML + ER
├─ README.md                documentación técnica completa
└─ AGENTS.md                instrucciones para agentes de IA
```

## 4. Tareas habituales

```bash
npm run dev                       # desarrollo en http://localhost:3000
npm run build                     # compila a dist/
node work/make_single_file.mjs    # regenera marchcore.html (entregable de un archivo)
node work/render_diagramas.mjs    # re-renderiza los 32 diagramas Mermaid
python3 work/build_informe.py     # regenera informe MD + HTML + DOCX
node work/build_pdf.mjs           # regenera el PDF del informe
```

Si vas a correr las pruebas automatizadas (Playwright):

```bash
npm i -D playwright && npx playwright install chromium
node work/smoke.mjs
node work/test_partituras.mjs
node work/test_coreo.mjs
```

## 5. Reiniciar los datos de demo

Borra `data/marching_band_db.json` y recarga la app: se vuelve a sembrar con 3 bandas,
24 estudiantes, 16 instrumentos, 2 coreografías y 2 composiciones.

## 6. Notas

- El proyecto tiene `mermaid` y `playwright` como dependencias de desarrollo **solo** para generar
  el informe y las pruebas; la app no los usa en tiempo de ejecución.
- `marchcore.html` funciona sin servidor (datos en `localStorage`); con `npm run dev` los datos
  viven además en `data/marching_band_db.json`.
- La documentación original del proyecto está en `uploads/` por si el agente necesita contexto
  histórico (es el PDF de especificación de 949 páginas).
