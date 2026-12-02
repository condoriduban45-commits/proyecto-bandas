// Regenera el ejecutable autocontenido marchcore.html a partir de dist/
import fs from 'node:fs';
import path from 'node:path';

const dist = 'dist';
const assets = path.join(dist, 'assets');
const files = fs.readdirSync(assets);
const cssFile = files.find((f) => f.endsWith('.css'));
const jsFile = files.find((f) => f.endsWith('.js'));
if (!cssFile || !jsFile) throw new Error('No se encontraron assets en dist/assets');

const css = fs.readFileSync(path.join(assets, cssFile), 'utf-8');
let js = fs.readFileSync(path.join(assets, jsFile), 'utf-8');
js = js.replace(/<\/script>/gi, '<\\/script>');

const html = `<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='22' fill='%230A1628'/%3E%3Ctext x='50' y='68' font-size='52' font-family='sans-serif' font-weight='bold' text-anchor='middle' fill='%2338BDF8'%3EM%3C/text%3E%3C/svg%3E" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>MARCHCORE · Band Management System</title>
    <style>${css}</style>
  </head>
  <body class="bg-[#060D1A] text-slate-100 antialiased selection:bg-sky-500 selection:text-white">
    <div id="root"></div>
    <script type="module">${js}</script>
  </body>
</html>
`;
fs.writeFileSync('marchcore.html', html);
console.log('marchcore.html generado:', (Buffer.byteLength(html) / 1024).toFixed(0), 'KB');
