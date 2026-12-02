// Capture the current table from an isolated, credential-free app. All APIs are mocked;
// all non-local browser requests are blocked. Never run a live encounter for these captures.
import { createRequire } from 'node:module';
import { mkdirSync,writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { replayComposition, replayStory, replayTexts, replayEarlierPlates } from '../../web/src/lib/replay.ts';
const require=createRequire(new URL('../../web/package.json',import.meta.url));
const {chromium}=require('playwright-core');
const origin=process.env.CAPTURE_ORIGIN||'http://127.0.0.1:3237';
if(new URL(origin).hostname!=='127.0.0.1') throw Error('Only a loopback test server is allowed.');
const out=fileURLToPath(new URL('../captures/current/',import.meta.url));mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const blocked=[],calls=[];
try{
 const context=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1,colorScheme:'light',reducedMotion:'reduce',serviceWorkers:'block'});
 await context.route('**/*',async route=>{
  const u=new URL(route.request().url());
  if(u.origin!==origin){blocked.push(u.origin);return route.abort();}
  if(!u.pathname.startsWith('/api/')) return route.continue();
  calls.push(u.pathname);
  const json=b=>route.fulfill({contentType:'application/json',body:JSON.stringify(b)});
  if(u.pathname==='/api/live/status')return json({claude:true,moma:false,hosted:false,model:'offline-fixture',budget:{limit:0,spent:0,reserved:0,remaining:0},speech:{configured:false,browser:false,budget:{limit:0,spent:0,reserved:0,remaining:0,rate_per_minute:0}}});
  if(u.pathname==='/api/live/compose')return json(replayComposition);
  if(u.pathname==='/api/live/story')return json(replayStory);
  if(u.pathname==='/api/live/plates'&&route.request().method()==='GET')return json({plates:replayEarlierPlates});
  throw Error('Unmocked API: '+u.pathname);
 });
 const page=await context.newPage();page.setDefaultTimeout(15000);
 await page.goto(origin+'/table-mode',{waitUntil:'networkidle'});await page.evaluate(()=>document.fonts.ready);
 await page.addStyleTag({content:'nextjs-portal{display:none!important}'});
 const shot=async name=>{await page.screenshot({path:out+'/'+name+'.png'});console.log('captured',name);};
 const both=async name=>{for(const seat of ['a','b'])await page.locator('.seat-'+seat).getByRole('button',{name,exact:true}).click();};
 await shot('01-warmup');await both('Continue');await both('Begin');
 await page.getByRole('textbox').fill(replayTexts.meal_a);await shot('02-memory');await page.getByRole('button',{name:'Done',exact:true}).click();
 await page.getByRole('textbox').fill(replayTexts.meal_b);await page.getByRole('button',{name:'Done',exact:true}).click();
 await both("We've both shared");
 await page.getByRole('textbox').fill(replayTexts.listening_a);await shot('03-listening');await page.getByRole('button',{name:'Done',exact:true}).click();
 await page.getByRole('textbox').fill(replayTexts.listening_b);await page.getByRole('button',{name:'Done',exact:true}).click();
 await both('See our plate');await shot('04-shared-dish');
 await page.locator('.seat-b .seat-plate').screenshot({path:out+'/dish-close.png'});
 await page.locator('.seat-b .seat-words').screenshot({path:out+'/listening-close.png'});
 const details=await page.locator('.seat-b .food-details button').count();
 if(details){await page.locator('.seat-b .food-details button').last().click();await shot('05-story-note');await page.locator('.seat-b .note-area').screenshot({path:out+'/story-note-close.png'});}
 // Open notes can hide the primary action; close via the actual close-note control if present.
 const close=page.locator('.seat-b').getByRole('button',{name:/Close/});if(await close.count())await close.first().click();
 await both('Name our plate');await shot('06-naming');await page.locator('.seat-b').screenshot({path:out+'/naming-close.png'});
 await both("We've named it");await page.getByRole('button',{name:'Keep it just for us',exact:true}).first().click();
 await page.locator('.feed-dish').first().waitFor();await page.locator('.feed-dish').nth(1).click();await shot('07-earlier-dishes');
 if(blocked.length)throw Error('Blocked external requests: '+blocked.join(','));
 writeFileSync(out+'/capture-record.json',JSON.stringify({revision:'63de887',staged:true,providerCalls:0,visitorData:false,externalRequests:blocked,apisMocked:[...new Set(calls)],memories:'Authored replay fixtures in web/src/lib/replay.ts'},null,2)+'\n');
 console.log('PASS: all API responses mocked; no external requests.');
}finally{await browser.close();}
