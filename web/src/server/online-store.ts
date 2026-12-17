import { randomBytes } from "node:crypto";
import type { SavedPlate } from "../lib/live-types.ts";
import { db } from "./db.ts";
import { LiveError } from "./errors.ts";
import { codePattern, pngOf } from "./keepsakes.ts";
import { PlateStoreError, contributionId, plateFingerprint, toSavedPlate } from "./plates.ts";

// The online copy's plates and keepsakes, in the database (db.ts). The same rules as the table
// computer's file: a plate is saved only when both people keep it, from the public fields only
// (toSavedPlate drops exact quotations and typed turns), and a keepsake is the dish's picture, linked
// by a random 128-bit code. A keepsake goes with its plate. At most MAX_ONLINE_PLATES are kept; past
// that the oldest plate (and its picture) is removed. Removing a plate by hand: delete its row in
// said_plates (Supabase's table editor), and its picture goes with it.

export const MAX_ONLINE_PLATES = 300;
export const MAX_ONLINE_PNG_BYTES = 1536 * 1024;
// The ring of earlier plates shows the newest ones.
const LIST_LIMIT = 60;
const plateIdPattern = /^plate-[0-9a-f-]{36}$/;

export async function savePlateOnline(input: unknown, identity: unknown, now = new Date()): Promise<SavedPlate> {
  const key = contributionId(identity);
  const plate = toSavedPlate(input, now);
  const fingerprint = plateFingerprint(plate);
  const pool = await db();
  const inserted = await pool.query(
    `insert into said_plates (id, saved_at, plate, contribution_id, fingerprint) values ($1, $2, $3, $4, $5)
     on conflict (contribution_id) do nothing returning id`,
    [plate.id, plate.saved_at, JSON.stringify(plate), key, fingerprint]);
  if (!inserted.rowCount) {
    // A retry of the same keep returns the plate already saved.
    const previous = await pool.query<{ plate: SavedPlate; fingerprint: string }>("select plate, fingerprint from said_plates where contribution_id = $1", [key]);
    const row = previous.rows[0];
    if (!row) throw new PlateStoreError("This contribution was removed from the table.", 410);
    if (row.fingerprint !== fingerprint) throw new PlateStoreError("This contribution id was used for a different plate.", 409);
    return row.plate;
  }
  await pool.query(
    `delete from said_plates where id in (select id from said_plates order by saved_at desc, id offset $1)`,
    [MAX_ONLINE_PLATES]);
  return plate;
}

// Newest first.
export async function listPlatesOnline(limit = LIST_LIMIT): Promise<SavedPlate[]> {
  const pool = await db();
  const result = await pool.query<{ plate: SavedPlate }>("select plate from said_plates order by saved_at desc, id limit $1", [limit]);
  return result.rows.map((row) => row.plate);
}

// The dish's picture for a saved plate. Returns the code for its phone link. Its errors are LiveErrors,
// for the keep route's handle().
export async function saveKeepsakeOnline(plateId: unknown, pngBase64: unknown): Promise<string> {
  if (typeof plateId !== "string" || !plateIdPattern.test(plateId)) throw new LiveError("That plate id isn't valid.", 400);
  const png = pngOf(pngBase64);
  // The table sends a 1024px picture, well under this; the cap keeps the free database from filling up.
  if (png.length > MAX_ONLINE_PNG_BYTES) throw new LiveError("The dish image is too large.", 413);
  const code = randomBytes(16).toString("hex");
  const pool = await db();
  // Inserts only when the plate exists and has no picture yet, so a picture never outlives its plate
  // and no one can pile pictures onto a plate from the public list.
  const result = await pool.query(
    `insert into said_keepsakes (code, plate_id, png) select $1, id, $3 from said_plates p
     where id = $2 and not exists (select 1 from said_keepsakes k where k.plate_id = p.id)`,
    [code, plateId, png]);
  if (!result.rowCount) throw new LiveError("That plate isn't on the table, or already has its picture.", 404);
  return code;
}

// The picture and the dish's name for a phone link, or null for an unknown or removed code.
export async function keepsakeOnline(code: string): Promise<{ png: Buffer; name: string | null } | null> {
  if (!codePattern.test(code)) return null;
  const pool = await db();
  const result = await pool.query<{ png: Buffer; name: string | null }>(
    "select k.png, p.plate->>'name' as name from said_keepsakes k join said_plates p on p.id = k.plate_id where k.code = $1",
    [code]);
  return result.rows[0] ?? null;
}
