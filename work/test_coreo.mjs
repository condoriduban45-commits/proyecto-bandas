import { chromium } from 'playwright';
const errs=[];
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1700,height:1050}});
p.on('pageerror',e=>errs.push('PAGEERR '+e.message.slice(0,200)));
p.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE '+m.text().slice(0,200)); });
await p.goto('http://localhost:3000/',{waitUntil:'networkidle'});
await p.getByText(/Administrador/i).first().click(); await p.waitForTimeout(1200);
await p.getByText('Estudio de Coreografías').first().click(); await p.waitForTimeout(2500);
await p.screenshot({path:'shots/61-coreo-personitas.png'});

// forma libre
await p.getByRole('button',{name:/Forma libre/i}).click(); await p.waitForTimeout(600);
const svg = p.getByTestId('lienzo-forma-libre');
const bb = await svg.boundingBox();
const pts=[[0.5,0.2],[0.75,0.45],[0.6,0.8],[0.35,0.75],[0.25,0.4],[0.5,0.5]];
for (const [fx,fy] of pts) { await p.mouse.click(bb.x+bb.width*fx, bb.y+bb.height*fy); await p.waitForTimeout(150); }
await p.screenshot({path:'shots/62-forma-libre.png'});
await p.getByRole('button',{name:/^Aplicar \(/}).click(); await p.waitForTimeout(1200);
await p.screenshot({path:'shots/63-forma-aplicada.png'});
console.log('toast forma libre:', await p.evaluate(()=>document.body.innerText.includes('Formación libre aplicada')));

// escanear imagen: subir una imagen generada con canvas (silueta)
await p.getByRole('button',{name:/Escanear imagen/i}).click(); await p.waitForTimeout(600);
const buf = await p.evaluate(()=>{
  const c=document.createElement('canvas'); c.width=200; c.height=200; const x=c.getContext('2d');
  x.fillStyle='#ffffff'; x.fillRect(0,0,200,200);
  x.fillStyle='#000000'; x.beginPath(); x.moveTo(100,15); x.lineTo(185,185); x.lineTo(15,185); x.closePath(); x.fill();
  return c.toDataURL('image/png');
});
const path='/tmp/silueta.png';
const fs=await import('fs');
fs.writeFileSync(path, Buffer.from(buf.split(',')[1],'base64'));
const input = p.locator('input[type=file]').last();
await input.setInputFiles(path);
await p.waitForTimeout(1500);
await p.screenshot({path:'shots/64-escaner.png'});
const detected = await p.evaluate(()=>document.querySelectorAll('svg circle[fill="#34D399"]').length);
console.log('puntos detectados en la silueta:', detected);
await p.getByRole('button',{name:/Aplicar formación/i}).click(); await p.waitForTimeout(1200);
await p.screenshot({path:'shots/65-forma-desde-imagen.png'});

// música: vincular + generar
await p.getByRole('button',{name:/Coreografiar/i}).click(); await p.waitForTimeout(700);
await p.screenshot({path:'shots/66-modal-musica.png'});
const antes = await p.evaluate(()=>document.querySelectorAll('[data-escena-tab]').length);
const antesEscenas = await p.evaluate(()=>document.querySelectorAll('button').length);
await p.getByRole('button',{name:/Generar escenas desde la música/i}).click(); await p.waitForTimeout(2000);
await p.screenshot({path:'shots/67-escenas-musica.png'});
const despues = await p.evaluate(()=>document.body.innerText.match(/Escena 1 de (\d+)/i)?.[1] || 'sin texto');
console.log('escenas antes/después:', antes, despues);
console.log('errors:', errs.length); errs.slice(0,5).forEach(e=>console.log(' -',e));
await b.close();
