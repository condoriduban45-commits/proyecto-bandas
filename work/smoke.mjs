import { chromium } from 'playwright';
const errors = [];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message.slice(0, 300)));
await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
await page.screenshot({ path: 'shots/01-login.png' });
console.log('TITLE:', await page.title());
console.log('BODY TEXT:', (await page.locator('body').innerText()).slice(0, 300).replace(/\n+/g, ' | '));

// demo admin login
const btn = page.getByText(/Administrador/i).first();
console.log('has admin demo button:', await btn.count());
await btn.click();
await page.waitForTimeout(2500);
await page.screenshot({ path: 'shots/02-dashboard.png', fullPage: false });
console.log('AFTER LOGIN:', (await page.locator('body').innerText()).slice(0, 400).replace(/\n+/g, ' | '));
await browser.close();
console.log('CONSOLE ERRORS:', errors.length);
errors.slice(0, 10).forEach((e) => console.log(' -', e));
