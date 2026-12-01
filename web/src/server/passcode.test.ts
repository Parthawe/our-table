import test from "node:test";
import assert from "node:assert/strict";
import { passcodeMatches } from "./passcode.ts";

const basic = (user: string, pass: string) => `Basic ${btoa(`${user}:${pass}`)}`;

test("the passcode gate accepts only the exact passcode, with any user name", () => {
  assert.equal(passcodeMatches(basic("anyone", "linen-table"), "linen-table"), true);
  assert.equal(passcodeMatches(basic("", "linen-table"), "linen-table"), true);
  assert.equal(passcodeMatches(basic("anyone", "linen-tabl"), "linen-table"), false);
  assert.equal(passcodeMatches(basic("anyone", "linen-table!"), "linen-table"), false);
  assert.equal(passcodeMatches(null, "linen-table"), false);
  assert.equal(passcodeMatches("Bearer linen-table", "linen-table"), false);
  assert.equal(passcodeMatches("Basic %%%not-base64", "linen-table"), false);
  assert.equal(passcodeMatches(`Basic ${btoa("linen-table")}`, "linen-table"), false, "Basic credentials must include a colon");
  assert.equal(passcodeMatches(`Basic ${Buffer.from("pair:café-table").toString("base64")}`, "café-table"), true);
});
