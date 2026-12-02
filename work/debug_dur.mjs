import { chromium } from 'playwright';
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1700,height:1000}});
p.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,300)));
p.on('console',m=>{ if(m.type()==='error') console.log('CONSOLE', m.text().slice(0,200)); });
await p.goto('http://localhost:3000/',{waitUntil:'networkidle'});
await p.getByText(/Administrador/i).first().click(); await p.waitForTimeout(1200);
await p.getByText('Creación de Partituras').first().click(); await p.waitForTimeout(2000);
const box = await p.evaluate(() => {
  const svgs=[...document.querySelectorAll('svg')].map(s=>s.getBoundingClientRect());
  const big=svgs.sort((a,b)=>b.width*b.height-a.width*a.height)[0];
  return {x:big.x,y:big.y,width:big.width};
});
const scale = box.width/960;
await p.mouse.click(box.x + 243*scale, box.y + 95);
await p.waitForTimeout(800);
const label = await p.evaluate(()=>{
  const el=[...document.querySelectorAll('div')].find(d=>d.textContent?.startsWith('Duración de la nota'));
  return el ? el.textContent.slice(0,200) : 'NO INSPECTOR';
});
console.log('label:', label);
const btn = p.getByRole('button',{name:/Alargar/i}).first();
console.log('botón alargar visible:', await btn.isVisible());
await btn.click();
await p.waitForTimeout(1200);
const label2 = await p.evaluate(()=>{
  const el=[...document.querySelectorAll('div')].find(d=>d.textContent?.startsWith('Duración de la nota'));
  return el ? el.textContent.slice(0,200) : 'NO INSPECTOR';
});
console.log('label tras alargar:', label2);
const toast = await p.evaluate(()=>document.body.innerText.includes('Duración actualizada'));
console.log('toast de duración:', toast);
await b.close();
