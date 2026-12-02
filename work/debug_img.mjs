import { chromium } from 'playwright';
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1700,height:1050}});
p.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,300)));
await p.goto('http://localhost:3000/',{waitUntil:'networkidle'});
await p.getByText(/Administrador/i).first().click(); await p.waitForTimeout(1200);
await p.getByText('Estudio de Coreografías').first().click(); await p.waitForTimeout(2500);
await p.getByRole('button',{name:/Escanear imagen/i}).click(); await p.waitForTimeout(600);
console.log('file inputs en el DOM:', await p.locator('input[type=file]').count());
const buf = await p.evaluate(()=>{
  const c=document.createElement('canvas'); c.width=200; c.height=200; const x=c.getContext('2d');
  x.fillStyle='#ffffff'; x.fillRect(0,0,200,200);
  x.fillStyle='#000000'; x.beginPath(); x.moveTo(100,15); x.lineTo(185,185); x.lineTo(15,185); x.closePath(); x.fill();
  return c.toDataURL('image/png');
});
const fs=await import('fs'); fs.writeFileSync('/tmp/silueta.png', Buffer.from(buf.split(',')[1],'base64'));
await p.locator('input[type=file]').last().setInputFiles('/tmp/silueta.png');
await p.waitForTimeout(1800);
// probar el pipeline dentro de la página con la misma imagen
const probe = await p.evaluate(async (dataUrl) => {
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej('load error'); img.src = dataUrl; });
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const ctx = c.getContext('2d'); ctx.drawImage(img,0,0);
  const d = ctx.getImageData(0,0,c.width,c.height).data;
  let dark = 0, transparent = 0;
  for (let i=0;i<d.length;i+=4){ if (d[i+3] < 30) transparent++; if (d[i] < 128) dark++; }
  return { w: img.width, h: img.height, dark, transparent, total: d.length/4 };
}, buf);
console.log('probe:', probe);
console.log('circulos verdes:', await p.evaluate(()=>document.querySelectorAll('svg circle[fill="#34D399"]').length));
console.log('circulos violeta:', await p.evaluate(()=>document.querySelectorAll('svg circle[fill="#A78BFA"]').length));
console.log('innerText modal:', await p.evaluate(()=>{const m=document.querySelector('.fixed.inset-0.z-\\[80\\]');return m?m.innerText.slice(0,300):'no modal';}));
await p.screenshot({path:'shots/64b-escaner.png'});
await b.close();
