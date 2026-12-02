import { chromium } from 'playwright';
const b = await chromium.launch(); const p = await b.newPage({viewport:{width:900,height:320}});
await p.goto('file:///home/user/work/glyphtest.html'); await p.waitForTimeout(500);
await p.screenshot({path:'shots/glyphs.png'}); await b.close();
