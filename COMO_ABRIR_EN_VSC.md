# MARCHCORE — BAND MANAGEMENT SYSTEM
**MÚSICA • DISCIPLINA • UNIDAD**
Cómo abrir y ejecutar el proyecto en Visual Studio Code
## 1. Instalar requisitos (una sola vez)
- Visual Studio Code: https://code.visualstudio.com/
- Node.js LTS (v18 o superior): https://nodejs.org/
- Verifica en la terminal: `node -v` y `npm -v`
## 2. Abrir el proyecto
1. Descomprime este ZIP en una carpeta local (ej. `C:\Proyectos\marching-band-manager` o `~/proyectos/marching-band-manager`).
2. Abre VS Code → `Archivo > Abrir Carpeta...` → selecciona la carpeta `marching-band-manager`.
   - O doble clic en `marchcore.code-workspace`.
3. VS Code sugerirá instalar las extensiones recomendadas (Tailwind CSS IntelliSense, ESLint, Prettier…). Acepta con `Instalar`.
## 3. Instalar dependencias y ejecutar
Abre la terminal integrada (`Terminal > Nueva terminal` o `` Ctrl+` ``) y ejecuta:
```bash
npm install     # instala dependencias (una sola vez)
npm run dev     # servidor de desarrollo en http://localhost:3000
```
Abre http://localhost:3000 en tu navegador.
Credenciales demo (clic en el botón de la pantalla de login):
- Administrador: admin@marchband.com / admin123
- Instructor: instructor@marchband.com / maestro123
- Asistente: asistente@marchband.com / asistente123
## 4. Otros comandos útiles
```bash
npm run build    # build de producción (TypeScript + Vite) en /dist
npm run preview  # previsualiza el build de producción
```
## 5. Estructura del proyecto
```
MARCHCORE/
├── index.html                  # HTML base de Vite
├── package.json                # dependencias y scripts
├── vite.config.ts              # servidor :3000 + API /api/db, /api/health, /api/schema
├── tailwind.config.js          # paleta navy/celeste
├── src/
│   ├── types/index.ts          # tipos TypeScript (DatabaseState, ModuleKey…)
│   ├── store/AppContext.tsx    # estado global + auth + persistencia /api/db
│   ├── data/                   # datos semilla (INITIAL_DATABASE, INITIAL_COMPOSICIONES)
│   ├── utils/                  # motores: formación, audio, teoría musical, exportación
│   └── components/             # 13 módulos (Bandas, Estudiantes, Coreografías, Creación de Partituras…)
├── supabase/migrations/        # 001 (17 tablas) + 002 (6 tablas, módulo partituras)
└── marchcore.html  # ejecutable de un solo archivo (bundle compilado)
```
## 6. Editar y depurar
- Los archivos clave están en `src/components/` (interfaz) y `src/utils/` (lógica/teoría musical).
- Punto de entrada de la app: `src/main.tsx` → `src/App.tsx` (router + sidebar).
- El SQL del esquema de base de datos: `supabase/migrations/`.
- La persistencia de datos en desarrollo se guarda en `data/marching_band_db.json` (se crea solo).
