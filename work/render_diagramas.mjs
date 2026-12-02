import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = '/home/user';
const diags = JSON.parse(fs.readFileSync(path.join(ROOT, 'work/diagramas.json'), 'utf-8'));

// lista plana: {id, seccion, titulo, descripcion, codigo}
const flat = [];
for (const d of diags) {
  if (d.secuencia) {
    flat.push({ id: `s-${d.slug}`, grupo: d.slug, nombre: d.nombre, tipo: 'secuencia', titulo: `${d.nombre} — Diagrama de secuencia`, descripcion: d.descripcion, codigo: d.secuencia });
    flat.push({ id: `u-${d.slug}`, grupo: d.slug, nombre: d.nombre, tipo: 'casos', titulo: `${d.nombre} — Casos de uso`, descripcion: d.descripcion, codigo: d.casos });
  } else {
    flat.push({ id: d.id, tipo: d.id.startsWith('01') ? 'er' : 'componentes', titulo: d.titulo, descripcion: d.descripcion, codigo: d.codigo });
  }
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json' };
const srv = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const file = path.join(ROOT, url === '/' ? 'work/render.html' : url);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.statusCode = 404; return res.end('404'); }
  res.setHeader('Content-Type', MIME[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => srv.listen(8097, r));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1800, height: 1200 }, deviceScaleFactor: 2 });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
await page.goto('http://localhost:8097/', { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 20000 });

let ok = 0, fail = 0;
for (const d of flat) {
  try {
    await page.evaluate(async ({ id, code }) => { await window.renderDiagram(id, code); }, { id: d.id, code: d.codigo });
    await page.waitForTimeout(250);
    const svgEl = page.locator('#stage svg').first();
    const box = await svgEl.boundingBox();
    // forzar tamaño natural
    await page.evaluate(() => {
      const s = document.querySelector('#stage svg');
      if (s) { s.removeAttribute('style'); s.style.maxWidth = 'none'; s.style.height = 'auto'; }
    });
    await page.waitForTimeout(150);
    await page.locator('#stage').screenshot({ path: `${ROOT}/docs/img/${d.id}.png` });
    const svgTxt = await page.evaluate(() => document.querySelector('#stage svg').outerHTML);
    fs.writeFileSync(`${ROOT}/docs/img/${d.id}.svg`, svgTxt, 'utf-8');
    ok++;
    console.log(`✓ ${d.id}  ${Math.round(box.width)}x${Math.round(box.height)}`);
  } catch (e) {
    fail++;
    console.log(`✗ ${d.id}: ${String(e).slice(0, 200)}`);
  }
}
console.log(`renderizados: ${ok} · fallidos: ${fail} · errores de página: ${errors.length}`);
if (errors.length) errors.slice(0, 3).forEach((e) => console.log(' -', e));
await browser.close();
srv.close();
fs.writeFileSync(path.join(ROOT, 'work/diagramas_flat.json'), JSON.stringify(flat, null, 1));
