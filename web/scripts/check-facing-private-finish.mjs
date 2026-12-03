import assert from "node:assert/strict";
import { fictionalTable } from "./facing-browser-fixture.mjs";
await fictionalTable(async ({page,calls,toKeep})=>{
 for(const [agreed,declines] of [[null,"b"],["a","b"],["b","a"]]){
  await toKeep();
  if(agreed)await page.locator(`.half-${agreed} .edge-button`).filter({hasText:"Keep it"}).click();
  await page.locator(`.half-${declines}`).getByRole("button",{name:"Finish without saving",exact:true}).click();
  await page.locator(".facing-table.is-clearing").waitFor();
  await page.locator(".half-a .post-it").filter({hasText:"Hold this note"}).waitFor();
  assert.equal(calls.filter(c=>c.path==="/api/live/plates"&&c.body).length,0);
  assert.equal(calls.filter(c=>c.path.endsWith("/keep")).length,0);
 }

 await toKeep();await page.clock.install();
 for(const seat of ["a","b"])await page.locator(`.half-${seat} .edge-button`).filter({hasText:"Keep it"}).click();
 await page.locator(".half-a").getByRole("button",{name:"Finish without saving",exact:true}).click();
 await page.clock.fastForward(2500);
 assert.equal(calls.filter(c=>c.path==="/api/live/plates"&&c.body).length,0,"private finish cancels a queued last Keep tap");
 console.log("PASS: either person can finish privately, including after the other agrees; table resets, no save or keepsake requests.");
});
