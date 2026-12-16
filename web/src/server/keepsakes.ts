import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { networkInterfaces } from "node:os";
import path from "node:path";
import QRCode from "qrcode";
import { LiveError } from "./errors.ts";
import { withFileLock } from "./file-lock.ts";

// Keepsakes: when both people agree to leave their plate on the table, the table also saves the dish
// as an image and shows a QR code. Scanning it on a phone on the same Wi-Fi opens /k/<code>, where the
// image can be kept. The image is only the painted dish: no words, names or answers. Each code is a
// random 128-bit value, so a link can't be guessed. Everything stays on this computer.
//
// The online copy (hosted) keeps no plates, so there a keepsake is only the dish's picture and the name
// the pair gave it: no words, answers or transcript. It is removed after HOSTED_KEEP_DAYS, and at most
// HOSTED_MAX are kept (the oldest go first). The host's disk is not permanent: Render's free web service
// has no persistent disk, so a redeploy, a restart or the instance sleeping when idle removes keepsakes
// sooner. The phone page then says the dish is no longer kept.

const dir = () => process.env.OUR_TABLE_KEEP_DIR || path.join(process.cwd(), ".data", "keepsakes");
const indexFile = () => path.join(dir(), "index.json");
const MAX_PNG_BYTES = 4 * 1024 * 1024;
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
export const codePattern = /^[0-9a-f]{32}$/;

export const HOSTED_KEEP_DAYS = 7;
export const HOSTED_MAX = 150;
const DAY_MS = 24 * 60 * 60 * 1000;

// plate_id is "" for a hosted keepsake, which carries its own name and an expiry instead.
type Entry = { code: string; plate_id: string; saved_at: string; name?: string; expires_at?: string };
const expired = (entry: Entry, now: number) => !!entry.expires_at && Date.parse(entry.expires_at) <= now;

function readIndex(): Entry[] {
  if (!existsSync(indexFile())) return [];
  const parsed = JSON.parse(readFileSync(indexFile(), "utf8"));
  if (!Array.isArray(parsed)) throw new LiveError("The keepsake list is unreadable.", 500);
  return parsed as Entry[];
}
function writeIndex(entries: Entry[]) {
  const tmp = `${indexFile()}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(entries, null, 2));
  renameSync(tmp, indexFile());
}
// Every read-modify-write of index.json holds this lock, so two saves (or a save and a removal) at
// once can't drop an entry. Each update takes milliseconds, so a lock held for 10 s is from a crash.
function lockedIndex<T>(work: () => T): T {
  mkdirSync(dir(), { recursive: true });
  return withFileLock(`${indexFile()}.lock`, work, {
    waitMs: 2000, staleMs: 10_000,
    busy: () => new LiveError("The keepsake list is busy. Try again in a moment.", 503),
  });
}

// The dish image a client sends: a PNG, 4 MB at most.
export function pngOf(pngBase64: unknown) {
  if (typeof pngBase64 !== "string" || pngBase64.length > Math.ceil(MAX_PNG_BYTES * 4 / 3) + 4) throw new LiveError("The dish image is missing or too large.", 400);
  const png = Buffer.from(pngBase64, "base64");
  if (png.length < 64 || png.length > MAX_PNG_BYTES || !png.subarray(0, 8).equals(PNG_MAGIC)) throw new LiveError("The dish image isn't a PNG.", 400);
  return png;
}

export function saveKeepsake(plateId: unknown, pngBase64: unknown, plateExists: (id: string) => boolean): string {
  if (typeof plateId !== "string" || !/^plate-[0-9a-f-]{36}$/.test(plateId)) throw new LiveError("That plate id isn't valid.", 400);
  if (!plateExists(plateId)) throw new LiveError("That plate isn't on the table.", 404);
  const png = pngOf(pngBase64);
  mkdirSync(dir(), { recursive: true });
  const code = randomBytes(16).toString("hex");
  writeFileSync(path.join(dir(), `${code}.png`), png);
  try {
    lockedIndex(() => writeIndex([...readIndex(), { code, plate_id: plateId, saved_at: new Date().toISOString() }]));
  } catch (error) {
    // An image with no index entry would never be removed with its plate.
    rmSync(path.join(dir(), `${code}.png`), { force: true });
    throw error;
  }
  return code;
}

// The online copy's keepsake: the dish's picture and its name only, for HOSTED_KEEP_DAYS. Each save
// first removes the expired ones, and the oldest past HOSTED_MAX.
export function saveHostedKeepsake(name: unknown, pngBase64: unknown, now = Date.now()): string {
  const png = pngOf(pngBase64);
  // Control characters are stripped from the name.
  const label = typeof name === "string" ? name.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 60) : "";
  mkdirSync(dir(), { recursive: true });
  const code = randomBytes(16).toString("hex");
  writeFileSync(path.join(dir(), `${code}.png`), png);
  try {
    lockedIndex(() => {
      const all = readIndex();
      const entry: Entry = { code, plate_id: "", saved_at: new Date(now).toISOString(), ...(label ? { name: label } : {}), expires_at: new Date(now + HOSTED_KEEP_DAYS * DAY_MS).toISOString() };
      const live = [...all.filter((item) => !expired(item, now)), entry];
      const kept = live.slice(Math.max(0, live.length - HOSTED_MAX));
      const staying = new Set(kept.map((item) => item.code));
      for (const item of all) if (!staying.has(item.code)) rmSync(path.join(dir(), `${item.code}.png`), { force: true });
      writeIndex(kept);
    });
  } catch (error) {
    rmSync(path.join(dir(), `${code}.png`), { force: true });
    throw error;
  }
  return code;
}

function entryFor(code: string, now = Date.now()): Entry | null {
  if (!codePattern.test(code)) return null;
  try {
    const entry = readIndex().find((item) => item.code === code);
    return entry && !expired(entry, now) ? entry : null;
  } catch { return null; }
}

// Which plate a keepsake belongs to, so its page can show the dish's name ("" for a hosted keepsake).
export function keepsakePlateId(code: string, now = Date.now()): string | null {
  return entryFor(code, now)?.plate_id ?? null;
}

// The name kept with a hosted keepsake.
export function keepsakeName(code: string, now = Date.now()): string | null {
  return entryFor(code, now)?.name ?? null;
}

export function keepsakeImage(code: string, now = Date.now()): Buffer | null {
  if (!codePattern.test(code)) return null;
  const file = path.join(dir(), `${code}.png`);
  if (!existsSync(file)) return null;
  // A hosted keepsake past its seven days is gone, even before the next save removes its file.
  try { if (readIndex().some((item) => item.code === code && expired(item, now))) return null; } catch { return null; }
  return readFileSync(file);
}

// When a plate is removed from the table, its keepsake images and links go too.
export function removeKeepsakesFor(plateId: string) {
  if (!existsSync(indexFile())) return;
  lockedIndex(() => {
    const entries = readIndex();
    const keep = entries.filter((entry) => entry.plate_id !== plateId);
    for (const entry of entries) if (entry.plate_id === plateId) rmSync(path.join(dir(), `${entry.code}.png`), { force: true });
    if (keep.length !== entries.length) writeIndex(keep);
  });
}

// The address a phone on the same network uses to reach this computer. OUR_TABLE_KEEP_ORIGIN overrides it.
export function keepOrigin(requestHost: string | null): string {
  const override = process.env.OUR_TABLE_KEEP_ORIGIN?.trim();
  if (override && /^https?:\/\/[^\s/]+$/.test(override)) return override;
  const port = requestHost?.match(/:(\d+)$/)?.[1] ?? "3100";
  return `http://${lanAddresses()[0]?.address ?? "127.0.0.1"}:${port}`;
}

// This computer's network IPv4 addresses, in the order keepOrigin considers them. /operator lists
// them so the operator can spot a VPN or bridge address and set OUR_TABLE_KEEP_ORIGIN instead.
export function lanAddresses() {
  return Object.entries(networkInterfaces()).flatMap(([name, items]) =>
    (items ?? []).filter((item) => item.family === "IPv4" && !item.internal).map((item) => ({ name, address: item.address })));
}

// The QR code as one SVG path (one unit per module), rendered by React as a <path>, never as markup.
export function qrPath(text: string) {
  const qr = QRCode.create(text, { errorCorrectionLevel: "M" });
  const size = qr.modules.size;
  let d = "";
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) if (qr.modules.get(x, y)) d += `M${x} ${y}h1v1h-1z`;
  return { size, d };
}
