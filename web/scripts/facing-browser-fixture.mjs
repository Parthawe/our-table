// Fictional browser fixture: no environment files, real microphone, visitor store or provider calls.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";
import { replayComposition, replayStory } from "../src/lib/replay.ts";

export async function fictionalTable(run) {
  for (const f of [".env", ".env.local", ".env.production", ".env.production.local"]) assert.equal(existsSync(f), false);
  const socket=createServer(); socket.listen(0,"127.0.0.1"); await once(socket,"listening"); const port=socket.address().port; await new Promise(r=>socket.close(r));
  const origin=`http://127.0.0.1:${port}`;
  const server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","--hostname","127.0.0.1","--port",String(port)],{
    env:{...process.env,ANTHROPIC_API_KEY:"",DEEPGRAM_API_KEY:"",MOMA_API_TOKEN:"",OUR_TABLE_PUBLIC_DEMO:"0",OUR_TABLE_HOSTED:"0",OUR_TABLE_PASSCODE:"",OUR_TABLE_BROWSER_SPEECH:"0",NEXT_TELEMETRY_DISABLED:"1"},stdio:["ignore","ignore","pipe"]});
  let browser;let errors="";server.stderr.on("data",v=>errors+=v);
  try {
    let ready=false;for(let i=0;i<120;i++){if(server.exitCode!==null)throw Error(errors);try{ready=(await fetch(origin)).ok}catch{}if(ready)break;await new Promise(r=>setTimeout(r,250));}assert.ok(ready);
    browser=await chromium.launch({executablePath:process.env.CHROME_PATH||"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",headless:true});
    const context=await browser.newContext({viewport:{width:1920,height:1080},reducedMotion:"reduce",serviceWorkers:"block"});
    const calls=[];let keepHandler=async()=>({url:origin+"/k/fictional",qr:{size:21,d:"M0 0h1v1h-1z"}});
    const json=(route,b,status=200)=>route.fulfill({status,contentType:"application/json",body:JSON.stringify(b)});
    await context.route("**/*",async route=>{
      const u=new URL(route.request().url());
      if(u.origin!==origin){assert.equal(route.request().resourceType(),"image","no external scripts or provider requests");return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"/>'});}
      if(!u.pathname.startsWith("/api/"))return route.continue();
      calls.push({path:u.pathname,body:route.request().method()==="POST"?route.request().postDataJSON():null});
      if(u.pathname.endsWith("/status"))return json(route,{claude:true,moma:false,hosted:false,model:"fictional",budget:{limit:0,spent:0,reserved:0,remaining:0},speech:{configured:false,browser:false,budget:{limit:0,spent:0,reserved:0,remaining:0,rate_per_minute:0}}});
      if(u.pathname.endsWith("/compose"))return json(route,replayComposition);
      if(u.pathname.endsWith("/story"))return json(route,replayStory);
      if(u.pathname.endsWith("/listen"))return json(route,{symbols:[],cue:"Two fictional memories."});
      if(u.pathname.endsWith("/words"))return json(route,{messages:{A:"Test",B:"Test"},signature:"Fictional",bubble:{link:"Test",dish:"Test",why:"Test"},ingredients:"Fictional fish and noodles"});
      if(u.pathname.endsWith("/plates/keep")){try{return json(route,await keepHandler(route.request().postDataJSON()))}catch(e){return json(route,{error:e.message},503)}}
      if(u.pathname.endsWith("/plates")){if(route.request().method()==="GET")return json(route,{plates:[]});return json(route,{plate:{...route.request().postDataJSON().plate,id:"plate-fictional-test",saved_at:"2026-12-02T15:00:00.000Z",consent:"both_seats_agreed_on_screen"}},201);}
      throw Error("Unmocked API "+u.pathname);
    });
    const page=await context.newPage();page.setDefaultTimeout(10000);
    const open=()=>page.goto(origin+"/table-mode?seats=stacked",{waitUntil:"networkidle"});
    const nameKeys=async(seat,text)=>{for(const ch of text)await page.locator(`.half-${seat} .name-keyboard`).getByRole("button",{name:new RegExp(`^${ch}$`,"i")}).click();};
    const toKeep=async()=>{
      await open();await page.getByRole("button",{name:"Continue without it",exact:true}).click();
      for(let i=0;i<5;i++){await page.keyboard.press("ArrowRight");await page.waitForTimeout(150);}
      for(const seat of ["a","b"]){await page.locator(`.half-${seat} .memory-ask`).waitFor();await nameKeys(seat,seat==="a"?"fish":"rice");await page.locator(`.half-${seat} .memory-done`).click();}
      await page.locator(".shared-plate.has-dish").waitFor();
      await nameKeys("a","test");
      for(const seat of ["a","b"])await page.locator(`.half-${seat} .key-done`).click();
      await page.locator(".half-a .edge-button").filter({hasText:"Keep it"}).waitFor();
    };
    await run({page,calls,open,toKeep,context,setKeepHandler:f=>keepHandler=f});
    await context.close();
  } finally {await browser?.close();const done=once(server,"exit");server.kill("SIGTERM");if(server.exitCode===null)await done;}
}
