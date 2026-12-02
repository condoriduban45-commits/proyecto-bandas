import { chromium } from 'playwright';
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1700,height:1000}});
p.on('pageerror',e=>console.log('PAGEERR', e.message.slice(0,150)));
const getDb = async () => (await (await fetch('http://localhost:3000/api/db')).json()).data;
await p.goto('http://localhost:3000/',{waitUntil:'networkidle'});
await p.getByText(/Administrador/i).first().click(); await p.waitForTimeout(1200);
await p.getByText('Creación de Partituras').first().click(); await p.waitForTimeout(2000);
// desactivar anacrusa y mirar estado
let db = await getDb();
console.log('anacrusa inicial:', db.composiciones[0].anacrusaPulsos, 'compases:', db.composiciones[0].compases.length);

// crear compás nuevo
await p.getByText(/Compases/i).first().click(); await p.waitForTimeout(400);
await p.getByRole('button',{name:/Insertar Compás/i}).click(); await p.waitForTimeout(1000);
db = await getDb();
const total = db.composiciones[0].compases.length;
console.log('compases tras insertar:', total);

// seleccionar compás 2 explícitamente desde el panel de ocupación
await p.getByRole('button',{name:new RegExp(`^2: `)}).click(); await p.waitForTimeout(500);
// tipo una nota
await p.keyboard.press('a'); await p.waitForTimeout(800);
db = await getDb(); let st = db.composiciones[0].pentagramas[0];
console.log('compás 2 tras 1 tecla:', JSON.stringify(st.notasPorCompas['2']));
await p.keyboard.press('s'); await p.waitForTimeout(800);
db = await getDb(); st = db.composiciones[0].pentagramas[0];
console.log('compás 2 tras 2 teclas:', JSON.stringify(st.notasPorCompas['2']));
await p.keyboard.press('d'); await p.keyboard.press('f'); await p.keyboard.press('g'); await p.waitForTimeout(1200);
db = await getDb(); st = db.composiciones[0].pentagramas[0];
console.log('compás 2 tras 5 teclas:', JSON.stringify((st.notasPorCompas['2']||[]).map(n=>n.duracion+'@'+n.pulsoInicio)));
await p.screenshot({path:'shots/58-debug.png'});
await b.close();
