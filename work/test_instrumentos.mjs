import { chromium } from 'playwright';
const errs=[];
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1700,height:1000}});
p.on('pageerror',e=>errs.push('PAGEERR '+e.message.slice(0,200)));
p.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE '+m.text().slice(0,200)); });
await p.goto('http://localhost:3000/',{waitUntil:'networkidle'});
await p.getByText(/Administrador/i).first().click(); await p.waitForTimeout(1200);
await p.getByText('Creación de Partituras').first().click(); await p.waitForTimeout(2000);
await p.getByRole('button',{name:/Instrum\./}).first().click(); await p.waitForTimeout(900);
const cards = await p.evaluate(()=>document.querySelectorAll('[data-instrumento-card]').length);
const total = await p.evaluate(()=>document.body.innerText.match(/(\d+)\s+instrumentos/i)?.[1] || '?');
console.log('tarjetas de instrumento:', cards, '| contador:', total);
await p.screenshot({path:'shots/70-instrumentos.png'});
// buscar piano y zampoña
for (const nombre of ['Piano','Zampoña']) {
  const inp = p.locator('input[placeholder*="uscar"]').first();
  if (await inp.count()) { await inp.fill(nombre); await p.waitForTimeout(700); }
  const found = await p.evaluate((n)=>document.body.innerText.toLowerCase().includes(n.toLowerCase()), nombre);
  console.log(`búsqueda "${nombre}" encontrada:`, found);
}
// limpiar búsqueda y añadir zampoña al score
const inp = p.locator('input[placeholder*="uscar"]').first();
if (await inp.count()) { await inp.fill('Zampoña'); await p.waitForTimeout(700); }
await p.screenshot({path:'shots/71-buscar-zampona.png'});
// reproducir 3 s
await p.getByRole('button',{name:/Reproducir Partitura/i}).click().catch(()=>{});
await p.waitForTimeout(3200);
await p.getByRole('button',{name:/^Detener$/i}).click().catch(()=>{});
await p.screenshot({path:'shots/72-reproduciendo.png'});
console.log('errors:', errs.length); errs.slice(0,5).forEach(e=>console.log(' -',e));
await b.close();
