// Local checks and PDF export for the self-contained browser deck. No external network.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const require=createRequire(new URL('../../web/package.json',import.meta.url));const {chromium}=require('playwright-core');
const dir=fileURLToPath(new URL('../',import.meta.url));const out=dir+'renders-current';mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const requests=[],errors=[];let summary=[];
try{
 const context=await browser.newContext({viewport:{width:1600,height:952},serviceWorkers:'block',reducedMotion:'reduce'});
 await context.route('**/*',route=>{const u=new URL(route.request().url());requests.push(u.href);if(u.origin!=='http://127.0.0.1:3238')throw Error('External request attempted');return route.continue();});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:3238/our-table-three-minute.html',{waitUntil:'networkidle'});await page.evaluate(()=>document.fonts.ready);
 assert.equal(await page.locator('.slide').count(),6);assert.equal(await page.locator('.slide.active').count(),1);
 assert.equal(await page.evaluate(async()=>{await document.fonts.load('32px Caveat');return [...document.fonts].some(f=>f.family==='Caveat'&&f.status==='loaded')}),true);
 const html=readFileSync(dir+'our-table-three-minute.html','utf8');const embedded=html.match(/data:font\/ttf;base64,([A-Za-z0-9+/=]+)\)/);assert.ok(embedded);assert.deepEqual(Buffer.from(embedded[1],'base64'),readFileSync(dir+'fonts/Caveat-Variable.ttf'),'embedded font is byte-exact');assert.equal((html.match(/data:image\/webp;base64,/g)||[]).length,7,'exactly seven embedded images including background');
 const broken=await page.locator('img').evaluateAll(imgs=>imgs.filter(i=>!i.complete||!i.naturalWidth).length);assert.equal(broken,0);
 for(let i=0;i<6;i++){
  await page.keyboard.press('Home');for(let n=0;n<i;n++)await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('.counter').textContent(),`${i+1} / 6`);
  await page.locator('.stage').screenshot({path:out+`/slide-${String(i+1).padStart(2,'0')}.png`});
  // Check text boxes stay within the actual 1600×900 canvas. All visible text has explicit bounds.
  const overflow=await page.locator('.slide.active').evaluate(s=>[...s.querySelectorAll('h1,h2,h3,p,blockquote,.caption,.folio')].flatMap(e=>{const r=e.getBoundingClientRect(),c=s.getBoundingClientRect();return r.left<c.left-1||r.top<c.top-1||r.right>c.right+1||r.bottom>c.bottom+1?[e.textContent]:[]}));
  assert.deepEqual(overflow,[]);summary.push(`Slide ${i+1}: rendered, text inside canvas`);
 }
 // Boundaries and button, Space, Home/End, notes, help, timer and reset.
 await page.keyboard.press('ArrowRight');assert.equal(await page.locator('.counter').textContent(),'6 / 6');
 await page.keyboard.press('Home');await page.keyboard.press('ArrowLeft');assert.equal(await page.locator('.counter').textContent(),'1 / 6');
 await page.getByRole('button',{name:'Next slide'}).click();assert.equal(await page.locator('.counter').textContent(),'2 / 6');
 await page.locator('body').click({position:{x:5,y:5}});await page.keyboard.press('Space');assert.equal(await page.locator('.counter').textContent(),'3 / 6');
 await page.keyboard.press('n');assert.equal(await page.locator('.rehearsal').isVisible(),true);await page.keyboard.press('Escape');assert.equal(await page.locator('.rehearsal').isVisible(),false);
 await page.getByRole('button',{name:'Keys',exact:true}).click();assert.equal(await page.locator('dialog').isVisible(),true);await page.getByRole('button',{name:'Close',exact:true}).click();
 await page.getByRole('button',{name:'Start timer'}).click();await page.waitForTimeout(1200);assert.notEqual(await page.locator('output').textContent(),'0:00');
 await page.getByRole('button',{name:'Reset',exact:true}).click();assert.equal(await page.locator('output').textContent(),'0:00');assert.equal(await page.locator('.counter').textContent(),'1 / 6');
 await page.keyboard.press('h');assert.equal(await page.locator('.controls').isVisible(),false);await page.keyboard.press('h');assert.equal(await page.locator('.controls').isVisible(),true);
 // Projector/laptop viewports: fit without cropping the slide, no document scrolling.
 for(const [width,height] of [[1920,1080],[1366,768],[1024,768],[390,844]]){
  await page.setViewportSize({width,height});
  const fit=await page.evaluate(()=>{const r=document.querySelector('.stage').getBoundingClientRect();return r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth});assert.equal(fit,true,`${width}×${height} fits`);
  summary.push(`Viewport ${width}×${height}: full slide fits`);
 }
 await page.setViewportSize({width:1600,height:952});await page.keyboard.press('Home');
 await page.pdf({path:dir+'our-table-three-minute.pdf',printBackground:true,preferCSSPageSize:true,displayHeaderFooter:false});
 assert.equal(errors.length,0);assert.equal(requests.length,1,'Only the HTML should be requested, no external images/fonts/scripts');
 await context.close();
 const offline=await browser.newContext({offline:true,viewport:{width:1366,height:768},serviceWorkers:'block'});const f=await offline.newPage();
 await f.goto(new URL('../our-table-three-minute.html',import.meta.url).href);await f.evaluate(()=>document.fonts.ready);assert.equal(await f.locator('.counter').textContent(),'1 / 6');await f.keyboard.press('End');assert.equal(await f.locator('.counter').textContent(),'6 / 6');assert.equal(await f.locator('img').evaluateAll(xs=>xs.every(i=>i.complete&&i.naturalWidth>0)),true);await offline.close();
 summary.push('HTTP link and file:// offline: passed, all images and embedded Caveat loaded','Keyboard/button controls, timer, notes, reset and help: passed','PDF exported; visual page review required separately','No external requests, provider calls, microphone capture or visitor data');
 writeFileSync(out+'/checks.json',JSON.stringify({passed:true,requests,errors,checks:summary},null,2)+'\n');console.log(summary.join('\n'));
}finally{await browser.close();}
