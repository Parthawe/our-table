import assert from "node:assert/strict";
import test from "node:test";
import { checkSaveTicket, issueSaveTicket, resetSaveTickets } from "./save-ticket.ts";

process.env.OUR_TABLE_TICKET_SECRET = "test-secret";
const dish = {
  components: [{ id: "c1", label: "Fried fish", source_slot: "B", evidence_quote: "x" }, { id: "c2", label: "Maggi", source_slot: "A", evidence_quote: "y" }],
  shapes: [{ component_id: "c1", d: "M0 0L1 1" }],
  origins: [{ slot: "A", summary: "His mom's Maggi." }, { slot: "B", summary: "Her dad's fish." }],
  combination_explanation: "Two kitchens.",
};
// What the table sends back: the same dish after a round trip through JSON, foods without their quotes.
const sent = () => {
  const copy = JSON.parse(JSON.stringify(dish));
  return { ...copy, name: "Any name", components: copy.components.map(({ id, label, source_slot }: Record<string, string>) => ({ id, label, source_slot })), traces: [], motifs: [] };
};

test("the dish this server composed can be saved, under any name, once per contribution", () => {
  resetSaveTickets();
  const ticket = issueSaveTicket(dish);
  checkSaveTicket(ticket, sent(), "contribution-1");
  checkSaveTicket(ticket, sent(), "contribution-1"); // a retry of the same keep
  assert.throws(() => checkSaveTicket(ticket, sent(), "contribution-2"), /already saved/);
});

test("a changed dish, a forged ticket or an old ticket is refused", () => {
  resetSaveTickets();
  const ticket = issueSaveTicket(dish);
  assert.throws(() => checkSaveTicket(ticket, { ...sent(), combination_explanation: "Something else." }, "c-1"), /doesn't match/);
  assert.throws(() => checkSaveTicket(ticket, { ...sent(), shapes: [{ component_id: "c1", d: "M9 9" }] }, "c-1"), /doesn't match/);
  assert.throws(() => checkSaveTicket(undefined, sent(), "c-1"), /doesn't match/);
  assert.throws(() => checkSaveTicket(`${ticket.slice(0, -1)}${ticket.endsWith("0") ? "1" : "0"}`, sent(), "c-1"), /doesn't match/);
  const old = issueSaveTicket(dish, Date.now() - 4 * 3600_000);
  assert.throws(() => checkSaveTicket(old, sent(), "c-1"), /waited too long/);
});
