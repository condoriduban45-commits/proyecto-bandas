import { chromium } from 'playwright';
const errs=[];
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1700,height:1000}});
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message.slice(0,200)));
p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,200));});
await p.goto('http://localhost:3000/',{waitUntil:'networkidle'});
await p.getByText(/Administrador/i).first().click(); await p.waitForTimeout(1200);
await p.getByText('Creación de Partituras').first().click(); await p.waitForTimeout(2000);

// 1. Pantalla completa
await p.getByRole('button',{name:/Pantalla completa/i}).first().click();
await p.waitForTimeout(800);
await p.screenshot({path:'shots/50-fullscreen.png'});
const backVisible = await p.getByRole('button',{name:/Volver al menú/i}).count();
console.log('boton volver al menu:', backVisible);

// 2. Teclado modal
await p.getByRole('button',{name:/^Teclado/i}).first().click();
await p.waitForTimeout(600);
await p.screenshot({path:'shots/51-teclado.png'});
await p.getByText('Configurar mi teclado').first().click();
await p.waitForTimeout(600);
await p.screenshot({path:'shots/52-keymap.png'});
await p.keyboard.press('Escape');
await p.waitForTimeout(300);
await p.getByRole('button',{name:/Listo/i}).first().click().catch(()=>{});
await p.getByRole('button',{name:/Entendido/i}).first().click().catch(()=>{});
await p.waitForTimeout(400);

// 3. Insertar notas con teclado (a,s,d,f)
await p.locator('body').click({position:{x:900,y:600}});
for (const k of ['a','s','d','f']) { await p.keyboard.press(k); await p.waitForTimeout(250); }
await p.screenshot({path:'shots/53-notas-teclado.png'});

// 4. Pestaña compases: anacrusa
await p.getByText(/Compases/i).first().click(); await p.waitForTimeout(800);
await p.screenshot({path:'shots/54-compases.png'});
await b.close();
console.log('errors:', errs.length); errs.slice(0,6).forEach(e=>console.log(' -',e));
