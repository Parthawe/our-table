import assert from "node:assert/strict";
import { fictionalTable } from "./facing-browser-fixture.mjs";
await fictionalTable(async({page,open,calls})=>{
 await open();
 const notices=page.locator(".capture-notice");assert.equal(await notices.count(),2);
 for(const n of await notices.all()){
  const text=await n.innerText();assert.match(text,/warm-up is not transcribed/);assert.match(text,/meal memory, good news and listening answer/);assert.match(text,/Google in Chrome/);assert.match(text,/Claude/);assert.match(text,/name, food labels and short story explanations/);
 }
 await page.screenshot({path:"/tmp/our-table-capture-notice.png"});
 await page.getByRole("button",{name:"Continue without it",exact:true}).click();
 assert.equal(await page.locator(".mic-overlay").count(),0);
 for(const [width,height] of [[1920,1080],[1366,768]]){
  await page.setViewportSize({width,height});
  await page.goto(new URL("/table-mode",page.url()).href);
  await page.getByRole("button",{name:"Continue without it",exact:true}).waitFor();
  await page.screenshot({path:`/tmp/our-table-capture-notice-${width}.png`});
  await page.getByRole("button",{name:"Continue without it",exact:true}).click();
 }
 assert.equal(calls.filter(c=>/speech|compose|listen|words/.test(c.path)).length,0,"reading/declining the notice never contacts services");
 await page.addInitScript(()=>{
  window.__recognizers=[];
  // Synthetic audio graph only. Never ask the OS for a microphone.
  navigator.mediaDevices.getUserMedia=async()=>{
   const audio=new AudioContext(), source=audio.createOscillator(), destination=audio.createMediaStreamDestination();
   source.connect(destination);source.start();
   destination.stream.getTracks().forEach(track=>{const stop=track.stop.bind(track);track.stop=()=>{window.__syntheticStops=(window.__syntheticStops||0)+1;stop();source.stop();void audio.close();};});
   return destination.stream;
  };
  navigator.mediaDevices.enumerateDevices=async()=>[];
  class FakeRecognition{
   continuous=false;interimResults=false;lang="";pending="";onstart=null;onresult=null;onend=null;onerror=null;
   constructor(){window.__recognizers.push(this);}
   start(){queueMicrotask(()=>this.onstart?.());}
   stop(){setTimeout(()=>{if(this.pending)this.onresult?.({resultIndex:0,results:[Object.assign([{transcript:this.pending}],{isFinal:true})]});this.onend?.();},300);}
   abort(){}
  }
  window.SpeechRecognition=FakeRecognition;window.webkitSpeechRecognition=FakeRecognition;
 });
 await page.goto(new URL("/table-mode?seats=stacked",page.url()).href);
 await page.getByRole("button",{name:"Allow microphone",exact:true}).click();
 await page.getByRole("button",{name:"Start the table",exact:true}).click();
 await page.getByRole("button",{name:"Stop listening",exact:true}).first().click();
 await page.waitForFunction(()=>window.__syntheticStops>0);
 assert.equal(await page.getByRole("button",{name:"Stop listening",exact:true}).count(),0);
 console.log("PASS: both seats see accurate capture/services/retention copy and can decline without capture or model calls.");
});
