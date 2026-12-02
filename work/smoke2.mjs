import { chromium } from 'playwright';
const errs = [];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
page.on('pageerror', (e) => errs.push('PAGEERROR: ' + e.message.slice(0, 200)));
await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
await page.getByText(/Administrador/i).first().click();
await page.waitForTimeout(2000);
await page.screenshot({ path: 'shots/10-dashboard.png' });

// Coreografías
await page.getByText('Estudio de Coreografías').first().click();
await page.waitForTimeout(2500);
await page.screenshot({ path: 'shots/11-coreografias.png' });

// Creación de Partituras
await page.getByText('Creación de Partituras').first().click();
await page.waitForTimeout(2500);
await page.screenshot({ path: 'shots/12-partituras.png' });

// Estudiantes
await page.getByText('Estudiantes').first().click();
await page.waitForTimeout(1500);
await page.screenshot({ path: 'shots/13-estudiantes.png' });

const nav = ['Gestión de Bandas','Control de Instrumentos','Biblioteca Musical','Planificación Musical','Ensayos y Asistencia','Presentaciones y Eventos','Reportes (PDF / Excel)','Backups y Base de Datos','Configuración y Roles'];
for (const n of nav) {
  await page.getByText(n, { exact: false }).first().click();
  await page.waitForTimeout(900);
  const txt = await page.locator('main, body').first().innerText();
  console.log(`OK ${n}: ${txt.replace(/\n+/g,' ').slice(0, 60)}`);
}
await page.screenshot({ path: 'shots/14-config.png' });
await browser.close();
console.log('ERRORS:', errs.length); errs.slice(0,8).forEach(e=>console.log(' -',e));
