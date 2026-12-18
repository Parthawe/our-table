import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { LiveError } from "./errors.ts";

// Online, a plate may be saved only with the dish this server composed for it. The compose route hands
// out a save ticket: a signature over the dish's foods, drawing, stories and explanation. Saving checks
// the ticket against the plate it's given, so a script can't post its own text or drawing to the ring
// of earlier plates that every visitor sees. The plate's name is the pair's own words and isn't bound;
// the listening lines, symbols and MoMA work aren't kept online (api/live/plates).
// The signature key is derived from the server's Anthropic key, so tickets survive a restart without a
// new setting. A ticket is good for three hours and for one contribution id while this server runs.

const TICKET_HOURS = 3;
const used = new Map<string, string>(); // ticket -> contribution id

type Dish = { components?: unknown; shapes?: unknown; origins?: unknown; combination_explanation?: unknown };

function key() {
  const secret = process.env.OUR_TABLE_TICKET_SECRET?.trim() || process.env.ANTHROPIC_API_KEY?.trim();
  if (!secret) throw new LiveError("Saving needs the server's key.", 503);
  return createHash("sha256").update(`said-over-dinner/save-ticket/${secret}`).digest();
}

// What the ticket covers: the parts of the dish Claude made, in the shape the client sends back.
export function dishDigest(dish: Dish) {
  const components = Array.isArray(dish.components) ? dish.components.map((item) => {
    const { id, label, source_slot } = (item ?? {}) as Record<string, unknown>;
    return { id, label, source_slot };
  }) : null;
  return createHash("sha256").update(JSON.stringify([components, dish.shapes ?? null, dish.origins ?? null, dish.combination_explanation ?? null])).digest("hex");
}

function sign(issued: number, digest: string) {
  return createHmac("sha256", key()).update(`${issued}.${digest}`).digest("hex");
}

export function issueSaveTicket(dish: Dish, now = Date.now()) {
  const issued = Math.floor(now / 1000);
  return `${issued}.${randomBytes(6).toString("hex")}.${sign(issued, dishDigest(dish))}`;
}

export function checkSaveTicket(ticket: unknown, dish: Dish, contribution: string, now = Date.now()) {
  const refuse = () => new LiveError("This plate can't be saved: it doesn't match the dish made at this table.", 403);
  if (typeof ticket !== "string" || !/^\d{9,11}\.[0-9a-f]{12}\.[0-9a-f]{64}$/.test(ticket)) throw refuse();
  const [issuedText, , signature] = ticket.split(".");
  const issued = Number(issuedText);
  if (now / 1000 - issued > TICKET_HOURS * 3600 || issued - now / 1000 > 300) throw new LiveError("This plate waited too long to be saved. Make a new one.", 410);
  const expected = Buffer.from(sign(issued, dishDigest(dish)), "hex");
  if (!timingSafeEqual(expected, Buffer.from(signature, "hex"))) throw refuse();
  const owner = used.get(ticket);
  if (owner && owner !== contribution) throw new LiveError("This plate was already saved.", 409);
  used.set(ticket, contribution);
  if (used.size > 5000) used.delete(used.keys().next().value!);
}

export function resetSaveTickets() { used.clear(); }
