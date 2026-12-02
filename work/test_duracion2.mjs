import { chromium } from 'playwright';
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1700,height:1000}});
p.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,150)));
const getDb = async () => (await (await fetch('http://localhost:3000/api/db')).json()).data;
await p.goto('http://localhost:3000/',{waitUntil:'networkidle'});
await p.getByText(/Administrador/i).first().click(); await p.waitForTimeout(1200);
await p.getByText('Creación de Partituras').first().click(); await p.waitForTimeout(2000);

// clic sobre la primera nota renderizada (círculo/elipse dentro del pentagrama)
const box = await p.evaluate(() => {
  const svgs=[...document.querySelectorAll('svg')].map(s=>s.getBoundingClientRect());
  const big=svgs.sort((a,b)=>b.width*b.height-a.width*a.height)[0];
  return {x:big.x,y:big.y,width:big.width,height:big.height};
});
// la nota 1 del pentagrama 1 está en x≈215+28=243, y≈ baseY (línea central) ~ 108 del viewBox
const scale = box.width / 960;
await p.mouse.click(box.x + 243*scale, box.y + 108);
await p.waitForTimeout(900);
let insp = await p.getByText(/Duración de la nota/i).count();
console.log('inspector tras clic en la nota:', insp);
if (!insp) {
  // probar un poco más arriba/abajo
  for (const dy of [95,100,115,120]) {
    await p.mouse.click(box.x + 243*scale, box.y + dy); await p.waitForTimeout(600);
    insp = await p.getByText(/Duración de la nota/i).count();
    if (insp) { console.log('acierta con dy=',dy); break; }
  }
}
await p.screenshot({path:'shots/59-inspector.png'});
if (insp) {
  await p.getByRole('button',{name:/Alargar/i}).first().click(); await p.waitForTimeout(900);
  let db=await getDb(); let st=db.composiciones[0].pentagramas[0];
  console.log('tras Alargar:', JSON.stringify((st.notasPorCompas['1']||[]).map(n=>n.duracion+'@'+n.pulsoInicio)));
  await p.getByRole('button',{name:/Acortar/i}).first().click(); await p.waitForTimeout(900);
  db=await getDb(); st=db.composiciones[0].pentagramas[0];
  console.log('tras Acortar:', JSON.stringify((st.notasPorCompas['1']||[]).map(n=>n.duracion+'@'+n.pulsoInicio)));
  await p.screenshot({path:'shots/60-duracion.png'});
}
await b.close();
