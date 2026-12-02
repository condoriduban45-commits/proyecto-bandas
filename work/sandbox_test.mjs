import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
const html = fs.readFileSync('/home/user/marchcore.html','utf-8');
const host = `<html><body style="margin:0"><iframe sandbox="allow-scripts" src="/marchcore.html" style="width:1500px;height:950px;border:0"></iframe></body></html>`;
const srv = http.createServer((req,res)=>{
  if (req.url.startsWith('/marchcore.html')) { res.setHeader('Content-Type','text/html'); res.end(html); }
  else { res.setHeader('Content-Type','text/html'); res.end(host); }
});
await new Promise(r=>srv.listen(8099,r));
const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1520,height:980}});
const msgs=[]; p.on('console',m=>{ if(m.type()==='error') msgs.push(m.text().slice(0,180)); });
p.on('pageerror',e=>msgs.push('PAGEERR '+e.message.slice(0,180)));
await p.goto('http://localhost:8099/',{waitUntil:'networkidle'});
await p.waitForTimeout(3500);
const frame = p.frames().find(f=>f.url().includes('marchcore.html'));
const txt = frame ? (await frame.locator('body').innerText().catch(()=>'')) : '';
console.log('texto en iframe sandbox:', txt.slice(0,140).replace(/\n/g,' | '));
await p.screenshot({path:'/home/user/shots/90-sandbox-preview.png'});
console.log('errores:', msgs.length); msgs.slice(0,4).forEach(m=>console.log(' -',m));
await b.close(); srv.close();
