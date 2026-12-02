import { chromium } from 'playwright';
const errs=[];
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1700,height:1000}});
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message.slice(0,200)));
await p.goto('http://localhost:3000/',{waitUntil:'networkidle'});
await p.getByText(/Administrador/i).first().click(); await p.waitForTimeout(1200);
await p.getByText('Creación de Partituras').first().click(); await p.waitForTimeout(2000);

const dbBefore = await (await fetch('http://localhost:3000/api/db')).json();
const compBefore = dbBefore.data.composiciones[0];
const staffBefore = compBefore.pentagramas[0];
const m1Before = (staffBefore.notasPorCompas['1']||[]).length;
console.log('notas compas 1 staff 1 ANTES:', m1Before);

// escribir 8 notas con el teclado (más de las que caben en 4 pulsos)
await p.locator('body').click({position:{x:1000,y:700}});
for (let i=0;i<8;i++){ await p.keyboard.press(['a','s','d','f','g','h','j','a'][i]); await p.waitForTimeout(180); }
await p.waitForTimeout(1200);

const dbAfter = await (await fetch('http://localhost:3000/api/db')).json();
const comp = dbAfter.data.composiciones[0];
const st = comp.pentagramas[0];
const dur = {redonda:4, blanca:2, negra:1, corchea:0.5, semicorchea:0.25, fusa:0.125, semifusa:0.0625};
let bad = 0;
const cap = comp.anacrusaPulsos && comp.anacrusaPulsos>0 ? Math.min(4, comp.anacrusaPulsos) : 4;
for (const [num, list] of Object.entries(st.notasPorCompas)) {
  const used = (list||[]).reduce((mx,n)=>Math.max(mx, n.pulsoInicio + (dur[n.duracion]||1)*(n.puntillo?1.5:1)*(n.tresillo?2/3:1)),0);
  const capacity = (Number(num)===1) ? cap : 4;
  if (used > capacity + 0.01) { bad++; console.log(`DESBORDE compás ${num}: ${used} > ${capacity}`); }
}
console.log('compas 1 notas DESPUÉS:', (st.notasPorCompas['1']||[]).length, '| desbordes:', bad);
console.log('anacrusaPulsos en DB:', comp.anacrusaPulsos);
await p.screenshot({path:'shots/55-capacidad.png'});
await b.close();
console.log('errors:', errs.length); errs.slice(0,4).forEach(e=>console.log(' -',e));
