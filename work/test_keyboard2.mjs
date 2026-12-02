import { chromium } from 'playwright';
const errs=[];
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1700,height:1000}});
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message.slice(0,200)));
await p.goto('http://localhost:3000/',{waitUntil:'networkidle'});
await p.getByText(/Administrador/i).first().click(); await p.waitForTimeout(1200);
await p.getByText('Creación de Partituras').first().click(); await p.waitForTimeout(2000);

const getDb = async () => (await (await fetch('http://localhost:3000/api/db')).json()).data;

// 1) insertar un compás vacío al final y seleccionarlo
await p.getByText(/Compases/i).first().click(); await p.waitForTimeout(500);
await p.getByRole('button',{name:/Insertar Compás/i}).click(); await p.waitForTimeout(1200);
let db = await getDb(); const comp0 = db.composiciones[0];
console.log('compases ahora:', comp0.compases.length);
// ir al último compás con PageDown x5
await p.locator('body').click({position:{x:1000,y:700}});
for (let i=0;i<6;i++){ await p.keyboard.press('PageDown'); await p.waitForTimeout(120); }
// 2) tecleamos 10 notas: solo deben caber 4 (4/4)
for (let i=0;i<10;i++){ await p.keyboard.press(['a','s','d','f','g','h','j','a','s','d'][i]); await p.waitForTimeout(160); }
await p.waitForTimeout(1200);
db = await getDb();
const comp = db.composiciones[0];
const st = comp.pentagramas[0];
const last = comp.compases.length;
const dur = {redonda:4, blanca:2, negra:1, corchea:0.5, semicorchea:0.25, fusa:0.125, semifusa:0.0625};
const usedOf = (l) => (l||[]).reduce((mx,n)=>Math.max(mx, n.pulsoInicio+(dur[n.duracion]||1)*(n.puntillo?1.5:1)*(n.tresillo?2/3:1)),0);
console.log('último compás', last, '→ notas:', (st.notasPorCompas[last]||[]).length, 'pulsos usados:', usedOf(st.notasPorCompas[last]));
let bad=0; for (const [n,l] of Object.entries(st.notasPorCompas)) { const cap=(Number(n)===1&&comp.anacrusaPulsos)?Math.min(4,comp.anacrusaPulsos):4; if (usedOf(l)>cap+0.01){bad++; console.log('DESBORDE', n, usedOf(l), cap);} }
console.log('desbordes totales:', bad);
await p.screenshot({path:'shots/56-teclado-ok.png'});

// 3) anacrusa: 1 pulso
await p.getByRole('button',{name:/^1 pulso$/i}).first().click(); await p.waitForTimeout(900);
db = await getDb();
console.log('anacrusa en DB:', db.composiciones[0].anacrusaPulsos);
await p.screenshot({path:'shots/57-anacrusa.png'});
await b.close();
console.log('errors:', errs.length); errs.slice(0,4).forEach(e=>console.log(' -',e));
