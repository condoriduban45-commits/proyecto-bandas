import { chromium } from 'playwright';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 150)));
await p.goto('file:///home/user/INFORME_DIAGRAMAS_MARCHCORE.html', { waitUntil: 'load', timeout: 120000 });
await p.waitForTimeout(1500);
console.log('figuras:', await p.locator('figure.fig').count(), '| svg inline:', await p.locator('figure.fig svg').count(),
            '| tablas:', await p.locator('table').count(), '| titulos h2:', await p.locator('h2').count());
console.log('errores:', errs.length, errs.slice(0, 2));
await p.screenshot({ path: 'shots/91-informe-html.png' });
await b.close();
