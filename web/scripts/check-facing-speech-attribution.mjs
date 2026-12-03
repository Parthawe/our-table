import assert from "node:assert/strict";
import { fictionalTable } from "./facing-browser-fixture.mjs";
await fictionalTable(async({page,open,calls})=>{
 await page.addInitScript(()=>{
  window.__recognizers=[];
  // Synthetic audio graph only. Never ask the OS for a microphone.
  navigator.mediaDevices.getUserMedia=async()=>{
   const audio=new AudioContext(), source=audio.createOscillator(), destination=audio.createMediaStreamDestination();
   source.connect(destination);source.start();
   destination.stream.getTracks().forEach(track=>{const stop=track.stop.bind(track);track.stop=()=>{stop();source.stop();void audio.close();};});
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
 await open();await page.getByRole("button",{name:"Allow microphone",exact:true}).click();
 await page.getByRole("button",{name:"Start the table",exact:true}).click();
 for(let i=0;i<2;i++){await page.keyboard.press("ArrowRight");await page.waitForTimeout(200);}
 await page.waitForFunction(()=>window.__recognizers.length>=2);
 await page.evaluate(()=>{window.__recognizers.at(-1).pending="Fictional A coconut fish";});
 const a=page.locator(".half-a .post-it:not(.is-next)");
 await a.focus();await page.keyboard.press("Enter");
 await page.waitForTimeout(900);
 await page.evaluate(()=>{window.__recognizers.at(-1).pending="Fictional B vegetable noodles";});
 await page.keyboard.press("PageDown"); // Staff advancing must drain B too.
 await page.waitForFunction(()=>document.querySelector(".half-a .post-it")?.textContent.includes("good"));
 // Early composition can be waiting on React's settled snapshot; inspect the actual mocked request.
 await page.waitForTimeout(900);
 const body=calls.find(c=>c.path.endsWith("/compose"))?.body;assert.ok(body,"composition started after both drained memories");
 assert.match(body.mealA,/Fictional A coconut fish/);assert.doesNotMatch(body.mealA,/vegetable noodles/);
 assert.match(body.mealB,/Fictional B vegetable noodles/);assert.doesNotMatch(body.mealB,/coconut fish/);
 console.log("PASS: synthetic microphone and delayed browser finals remain with A/B through real note handoffs; no hardware or providers used.");
});
