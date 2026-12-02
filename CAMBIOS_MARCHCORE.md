# Cambios de identidad — MARCHCORE
**Nombre oficial:** MARCHCORE  
**Subtítulo:** BAND MANAGEMENT SYSTEM  
**Eslogan:** MÚSICA • DISCIPLINA • UNIDAD
## Cambios realizados
- Unificada la marca visible en el acceso, menú lateral, títulos de ventana y documentos exportados.
- Actualizados textos de perfil, proyectos de coreografía, restauración de respaldos y encabezados SQL.
- Actualizados `package.json` y `package-lock.json` para que el paquete se identifique como `marchcore`.
- Renombrados los HTML entregables a `marchcore.html` y `marchcore-codigo-html.html`.
- Conservados los módulos y la lógica existente; no se ha reconstruido la aplicación desde cero.
## Verificación
Se intentó ejecutar `npm run build`, pero la instalación de dependencias no terminó dentro del entorno de trabajo y TypeScript reportó
definiciones de tipos incompletas. Por eso, esta entrega conserva el HTML ejecutable existente con la marca actualizada, pero el bundle no
pudo regenerarse desde el código fuente en este entorno.
## Ejecutar en Visual Studio Code
Desde la carpeta del proyecto:
```bash
npm install
npm run dev
```
Para validar la compilación:
```bash
npm run build
```
