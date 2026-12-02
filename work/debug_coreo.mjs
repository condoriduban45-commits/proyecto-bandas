import { chromium } from 'playwright';
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1700,height:1050}});
p.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,300)));
p.on('console',m=>{ if(m.type()==='error') console.log('CONSOLE',m.text().slice(0,300)); });
await p.goto('http://localhost:3000/',{waitUntil:'networkidle'});
await p.getByText(/Administrador/i).first().click(); await p.waitForTimeout(1200);
await p.getByText('Estudio de Coreografías').first().click(); await p.waitForTimeout(2500);
await p.getByRole('button',{name:/Forma libre/i}).click(); await p.waitForTimeout(600);
const svg = p.locator('svg.cursor-crosshair').first();
const bb = await svg.boundingBox();
for (const [fx,fy] of [[0.5,0.2],[0.75,0.45],[0.6,0.8],[0.35,0.75],[0.25,0.4],[0.5,0.5]]) {
  await p.mouse.click(bb.x+bb.width*fx, bb.y+bb.height*fy); await p.waitForTimeout(150);
}
const btnText = await p.evaluate(()=>[...document.querySelectorAll('button')].map(b=>b.textContent?.trim()).filter(t=>t&&t.startsWith('Aplicar')));
console.log('botones aplicar:', btnText);
const btn = p.getByRole('button',{name:/^Aplicar \(/}).first();
console.log('visible:', await btn.isVisible(), 'enabled:', await btn.isEnabled());
await btn.click({force:true});
await p.waitForTimeout(1500);
console.log('modal sigue abierto:', await p.evaluate(()=>!!document.querySelector('.cursor-crosshair')));
console.log('toast:', await p.evaluate(()=>{const t=document.body.innerText; return t.includes('Formación libre aplicada')?'ok':t.slice(0,0)+'no';}));
await p.screenshot({path:'shots/62b-forma-libre.png'});
await b.close();
