import test from "node:test";
import assert from "node:assert/strict";

// The online store against a real Postgres. Runs only when TEST_DATABASE_URL names a throwaway
// database (its said_ tables are dropped first); otherwise every test here is skipped.
const url = process.env.TEST_DATABASE_URL;
const skip = !url && "set TEST_DATABASE_URL to a throwaway Postgres database to run these";

const plate = (name = "Pe'je Maggi") => ({
  name,
  components: [{ id: "fish", label: "Fried fish", source_slot: "A" }, { id: "maggi", label: "Vegetable Maggi", source_slot: "B" }],
  shapes: [
    { component_id: "fish", d: "M120 200 C140 160 200 160 220 200 Z", fill: "#c98a4b", stroke: "#3b3027", stroke_width: 2, opacity: 1 },
    { component_id: "maggi", d: "M220 220 q20 -10 40 0 t40 0", fill: "none", stroke: "#e2b04a", stroke_width: 3, opacity: 0.9 },
  ],
  origins: [{ slot: "A", summary: "A father's fried fish." }, { slot: "B", summary: "A mother's Maggi." }],
  combination_explanation: "Fish on noodles.",
  traces: [{ id: "t", listener_slot: "B", source_slot: "A", component_id: "fish", wording: "quotation", text: "exact words", explanation: "It stayed." }],
  motifs: [],
});
// The smallest valid PNG header and a body, base64.
const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(80, 7)]).toString("base64");

async function fresh() {
  process.env.DATABASE_URL = url;
  const { db } = await import("./db.ts");
  const pool = await db();
  await pool.query("delete from said_keepsakes; delete from said_plates;");
  return import("./online-store.ts");
}

test.after(async () => { if (url) await (await import("./db.ts")).closeDb(); });

test("a kept plate is saved once, listed newest first, without exact quotations", { skip }, async () => {
  const store = await fresh();
  const first = await store.savePlateOnline(plate("First"), "contribution-aaaaaaaa", new Date("2026-12-04T10:00:00Z"));
  const again = await store.savePlateOnline(plate("First"), "contribution-aaaaaaaa", new Date("2026-12-04T10:05:00Z"));
  assert.equal(again.id, first.id, "a retried keep returns the same plate");
  await store.savePlateOnline(plate("Second"), "contribution-bbbbbbbb", new Date("2026-12-04T11:00:00Z"));
  const listed = await store.listPlatesOnline();
  assert.deepEqual(listed.map((item) => item.name), ["Second", "First"]);
  assert.equal(listed[1].traces[0].text, "", "exact words are never stored");
  await assert.rejects(store.savePlateOnline(plate("Other"), "contribution-aaaaaaaa"), /different plate/);
});

test("a keepsake belongs to a saved plate and goes with it", { skip }, async () => {
  const store = await fresh();
  const saved = await store.savePlateOnline(plate(), "contribution-cccccccc");
  const code = await store.saveKeepsakeOnline(saved.id, png);
  assert.match(code, /^[0-9a-f]{32}$/);
  const kept = await store.keepsakeOnline(code);
  assert.equal(kept?.name, "Pe'je Maggi");
  assert.equal(kept?.png.toString("base64"), png);
  await assert.rejects(store.saveKeepsakeOnline("plate-00000000-0000-0000-0000-000000000000", png), /isn't on the table/);
  assert.equal(await store.keepsakeOnline("0".repeat(32)), null);
  const { db } = await import("./db.ts");
  await (await db()).query("delete from said_plates where id = $1", [saved.id]);
  assert.equal(await store.keepsakeOnline(code), null, "removing the plate removes its picture");
});

test("past the limit, the oldest plates are removed", { skip }, async () => {
  const store = await fresh();
  for (let i = 0; i < store.MAX_ONLINE_PLATES + 2; i += 1) {
    await store.savePlateOnline(plate(`P${i}`), `contribution-${String(i).padStart(8, "0")}`, new Date(Date.UTC(2026, 11, 4, 0, 0, i)));
  }
  const { db } = await import("./db.ts");
  const count = await (await db()).query("select count(*)::int as n from said_plates");
  assert.equal(count.rows[0].n, store.MAX_ONLINE_PLATES);
  const names = (await store.listPlatesOnline(1000)).map((item) => item.name);
  assert.ok(!names.includes("P0") && !names.includes("P1") && names.includes(`P${store.MAX_ONLINE_PLATES + 1}`));
});

test("Claude spending carries over a restart of the online copy", { skip }, async () => {
  const { mkdtempSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const path = await import("node:path");
  const dir = mkdtempSync(path.join(tmpdir(), "said-spend-"));
  const saved = { hosted: process.env.OUR_TABLE_HOSTED, ledger: process.env.OUR_TABLE_LEDGER_FILE };
  process.env.OUR_TABLE_HOSTED = "1";
  process.env.DATABASE_URL = url;
  try {
    const { db } = await import("./db.ts");
    await (await db()).query("delete from said_spend");
    const spend = await import("./spend-online.ts");
    const ledger = await import("./ledger.ts");
    // First run: one call that cost $0.40.
    spend.resetCarriedSpend();
    process.env.OUR_TABLE_LEDGER_FILE = path.join(dir, "run-1.json");
    const id = await ledger.reserve("compose", 0.5);
    await ledger.settle(id, { model: "claude-haiku-5-5", input_tokens: 0, output_tokens: 800_000 });
    // A restart wipes the ledger file; the database still has the $0.40.
    spend.resetCarriedSpend();
    process.env.OUR_TABLE_LEDGER_FILE = path.join(dir, "run-2.json");
    assert.equal(ledger.budgetStatus(await spend.carriedSpend()).spent, 0.4);
    await assert.rejects(ledger.reserve("compose", 1.2), ledger.BudgetError, "the limit counts the earlier run");
    await ledger.reserve("compose", 1.0);
  } finally {
    if (saved.hosted === undefined) delete process.env.OUR_TABLE_HOSTED; else process.env.OUR_TABLE_HOSTED = saved.hosted;
    if (saved.ledger === undefined) delete process.env.OUR_TABLE_LEDGER_FILE; else process.env.OUR_TABLE_LEDGER_FILE = saved.ledger;
    rmSync(dir, { recursive: true, force: true });
  }
});
