import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = '/home/user';
const MIME = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css' };
const srv = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const file = path.join(ROOT, url === '/' ? 'INFORME_DIAGRAMAS_MARCHCORE.html' : url);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.statusCode = 404; return res.end('404'); }
  res.setHeader('Content-Type', MIME[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => srv.listen(8096, r));

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:8096/', { waitUntil: 'load', timeout: 120000 });
await page.waitForTimeout(2500);
await page.pdf({
  path: `${ROOT}/INFORME_DIAGRAMAS_MARCHCORE.pdf`,
  format: 'A4',
  landscape: true,
  printBackground: true,
  margin: { top: '13mm', bottom: '13mm', left: '11mm', right: '11mm' },
  displayHeaderFooter: true,
  headerTemplate: '<div style="font-size:7px;color:#8899aa;width:100%;padding:0 12mm">MARCHCORE · Informe técnico de diagramas UML y modelo de datos</div>',
  footerTemplate: '<div style="font-size:7px;color:#8899aa;width:100%;padding:0 12mm;text-align:right">Página <span class="pageNumber"></span> de <span class="totalPages"></span></div>',
});
await browser.close();
srv.close();
const kb = Math.round(fs.statSync(`${ROOT}/INFORME_DIAGRAMAS_MARCHCORE.pdf`).size / 1024);
console.log('PDF ✓', kb, 'KB');
