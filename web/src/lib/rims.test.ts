import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { RIMS, pickRims, rimSrc } from "./rims.ts";

const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../public/rims");

test("every rim image exists and is credited", () => {
  const credits = readFileSync(path.join(publicDir, "README.md"), "utf8");
  for (const rim of RIMS) {
    assert.ok(existsSync(path.join(publicDir, rim.file)), rim.file);
    assert.match(credits, new RegExp("`" + rim.file.replace(".", "\\.") + "`"), `${rim.file} is credited`);
  }
});

test("each encounter gets two different rims, and any index maps to a rim", () => {
  for (const r of [0, 0.19, 0.2, 0.5, 0.79, 0.8, 0.999]) for (const q of [0, 0.3, 0.999]) {
    let call = 0;
    const [a, b] = pickRims(() => (call++ === 0 ? r : q));
    assert.notEqual(a, b);
    assert.ok(a >= 0 && a < RIMS.length && b >= 0 && b < RIMS.length);
  }
  assert.equal(rimSrc(RIMS.length), rimSrc(0));
  assert.equal(rimSrc(-1), rimSrc(RIMS.length - 1));
});
