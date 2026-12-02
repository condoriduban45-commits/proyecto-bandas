import { chromium } from 'playwright';
const errs=[];
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1700,height:1000}});
p.on('pageerror',e=>errs.push('PAGEERR '+e.message.slice(0,200)));
p.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE '+m.text().slice(0,200)); });
await p.goto('http://localhost:3000/',{waitUntil:'networkidle'});
await p.getByText(/Administrador/i).first().click(); await p.waitForTimeout(1200);
await p.getByText('Creación de Partituras').first().click(); await p.waitForTimeout(2000);
await p.getByRole('button',{name:/Instrum\./}).first().click(); await p.waitForTimeout(700);
const antes = await p.evaluate(()=>document.body.innerText.match(/Pentagramas en la Composición \((\d+)\)/)?.[1]);
for (const q of ['Piano de Concierto','Zampoña']) {
  const inp = p.locator('input[placeholder*="piano, zampoña"]').first();
  await inp.fill(q); await p.waitForTimeout(600);
  await p.getByRole('button',{name:/^\+ Añadir$/}).first().click(); await p.waitForTimeout(1500);
}
const despues = await p.evaluate(()=>document.body.innerText.match(/Pentagramas en la Composición \((\d+)\)/)?.[1]);
console.log('pentagramas antes/después:', antes, '→', despues);
await p.screenshot({path:'shots/73-instrumentos-añadidos.png'});
// reproducir 4 s
await p.getByRole('button',{name:/Reproducir Partitura/i}).click(); await p.waitForTimeout(4200);
await p.getByRole('button',{name:/^Detener$/i}).click().catch(()=>{});
await p.waitForTimeout(400);
await p.screenshot({path:'shots/74-reproduccion.png'});
console.log('errors:', errs.length); errs.slice(0,5).forEach(e=>console.log(' -',e));
await b.close();
