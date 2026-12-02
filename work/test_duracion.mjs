import { chromium } from 'playwright';
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1700,height:1000}});
p.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,150)));
const getDb = async () => (await (await fetch('http://localhost:3000/api/db')).json()).data;
await p.goto('http://localhost:3000/',{waitUntil:'networkidle'});
await p.getByText(/Administrador/i).first().click(); await p.waitForTimeout(1200);
await p.getByText('Creación de Partituras').first().click(); await p.waitForTimeout(2000);
// ir a compás 1 (sin anacrusa para tener espacio) — desactivar anacrusa
await p.getByText(/Compases/i).first().click(); await p.waitForTimeout(400);
await p.getByRole('button',{name:/Sin anacrusa/i}).click(); await p.waitForTimeout(700);
// clic sobre una nota del pentagrama 1: usar el inspector
// el SVG de la partitura es el de mayor área
const box = await p.evaluate(() => {
  const svgs = [...document.querySelectorAll('svg')].map((s) => ({ r: s.getBoundingClientRect() }));
  const big = svgs.sort((a, b) => b.r.width * b.r.height - a.r.width * a.r.height)[0].r;
  return { x: big.x, y: big.y, width: big.width, height: big.height };
});
console.log('svg partitura:', box);
await p.mouse.click(box.x + 250, box.y + 120);
await p.waitForTimeout(900);
const insp = await p.getByText(/Duración de la nota/i).count();
console.log('inspector de duración visible:', insp);
await p.screenshot({path:'shots/59-inspector.png'});
if (insp > 0) {
  // pulsar "Alargar"
  await p.getByRole('button',{name:/Alargar/i}).first().click(); await p.waitForTimeout(900);
  let db = await getDb(); let st = db.composiciones[0].pentagramas[0];
  console.log('tras Alargar, compás 1:', JSON.stringify((st.notasPorCompas['1']||[]).map(n=>n.duracion+'@'+n.pulsoInicio)));
  // pulsar figura "Redonda" del selector de duración (7 botones)
  await p.getByRole('button',{name:/Acortar/i}).first().click(); await p.waitForTimeout(900);
  db = await getDb(); st = db.composiciones[0].pentagramas[0];
  console.log('tras Acortar, compás 1:', JSON.stringify((st.notasPorCompas['1']||[]).map(n=>n.duracion+'@'+n.pulsoInicio)));
  await p.screenshot({path:'shots/60-duracion.png'});
}
await b.close();
