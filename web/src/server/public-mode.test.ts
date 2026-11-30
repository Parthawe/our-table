import test from "node:test";
import assert from "node:assert/strict";
import { claudeConfigured } from "./claude.ts";
import { publicDemo } from "./public-mode.ts";

test("public demo mode turns Claude off even when a key is present", () => {
  const saved = { key: process.env.ANTHROPIC_API_KEY, flag: process.env.OUR_TABLE_PUBLIC_DEMO };
  try {
    process.env.ANTHROPIC_API_KEY = "test-key-not-real";
    delete process.env.OUR_TABLE_PUBLIC_DEMO;
    assert.equal(publicDemo(), false);
    assert.equal(claudeConfigured(), true);
    process.env.OUR_TABLE_PUBLIC_DEMO = "1";
    assert.equal(publicDemo(), true);
    assert.equal(claudeConfigured(), false);
  } finally {
    if (saved.key === undefined) delete process.env.ANTHROPIC_API_KEY; else process.env.ANTHROPIC_API_KEY = saved.key;
    if (saved.flag === undefined) delete process.env.OUR_TABLE_PUBLIC_DEMO; else process.env.OUR_TABLE_PUBLIC_DEMO = saved.flag;
  }
});
