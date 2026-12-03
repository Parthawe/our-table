import assert from "node:assert/strict";
import { fictionalTable } from "./facing-browser-fixture.mjs";
await fictionalTable(async ({page,calls,toKeep,setKeepHandler})=>{
 let release;let attempts=0;const held=new Promise(r=>release=r);
 setKeepHandler(async()=>{if(++attempts===1){await held;throw Error("Fictional phone-code failure");}return {url:"http://127.0.0.1/k/fictional",qr:{size:21,d:"M0 0h1v1h-1z"}};});
 try{
  await toKeep();for(const seat of ["a","b"])await page.locator(`.half-${seat} .edge-button`).filter({hasText:"Keep it"}).click();
  await page.getByText("Making your phone code…",{exact:true}).waitFor();
  await page.clock.install();await page.clock.fastForward(25_000);
  assert.equal(await page.locator(".facing-table.is-clearing").count(),0);
  release();await page.getByRole("button",{name:"Try phone code again",exact:true}).waitFor();
  await page.clock.fastForward(25_000);assert.equal(await page.locator(".facing-table.is-clearing").count(),0);
  await page.getByRole("button",{name:"Try phone code again",exact:true}).click();
  await page.getByRole("img",{name:"QR code to keep the dish on your phone"}).waitFor();
  assert.equal(calls.filter(c=>c.path==="/api/live/plates"&&c.body).length,1);
  assert.equal(calls.filter(c=>c.path.endsWith("/compose")).length,1);
  assert.equal(attempts,2);
  await page.clock.fastForward(19_000);await page.mouse.click(1900,1000);await page.clock.fastForward(2000);
  assert.equal(await page.locator(".facing-table.is-clearing").count(),0,"touch extends QR viewing");
  await page.clock.fastForward(21_000);await page.locator(".facing-table.is-clearing").waitFor();
  console.log("PASS: slow code, error, retry and ready states; no duplicate save/compose; code-ready inactivity window respects touches.");
 }finally{release?.();}
});
