import test from "node:test";
import assert from "node:assert/strict";
import { claudeConfigured } from "./claude.ts";
import { publicDemo, publicPageDestination } from "./public-mode.ts";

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

test("the about page is open in every hosted mode", () => {
  const names = ["OUR_TABLE_PUBLIC_DEMO", "OUR_TABLE_HOSTED", "OUR_TABLE_OPEN"] as const;
  const saved = Object.fromEntries(names.map((name) => [name, process.env[name]]));
  const set = (values: Partial<Record<(typeof names)[number], string>>) => {
    for (const name of names) if (values[name] === undefined) delete process.env[name]; else process.env[name] = values[name];
  };
  try {
    for (const mode of [{}, { OUR_TABLE_PUBLIC_DEMO: "1" }, { OUR_TABLE_HOSTED: "1" }, { OUR_TABLE_HOSTED: "1", OUR_TABLE_OPEN: "1" }]) {
      set(mode);
      assert.equal(publicPageDestination("/about"), null, JSON.stringify(mode));
    }
    // The open site still sends /operator home, so the check above isn't trivially true.
    set({ OUR_TABLE_HOSTED: "1", OUR_TABLE_OPEN: "1" });
    assert.equal(publicPageDestination("/operator"), "/");
  } finally {
    for (const name of names) if (saved[name] === undefined) delete process.env[name]; else process.env[name] = saved[name];
  }
});
