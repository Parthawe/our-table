import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { withFileLock } from "./file-lock.ts";
import { motifKeys } from "../lib/live-types.ts";
import type { SavedPlate } from "../lib/live-types.ts";

// Plates a pair chose to leave on the table for later pairs. Local file only,
// git-ignored, never sent anywhere. The snapshot is built from an allowlist:
// evidence quotes, quoted trace words and the typed turns are never accepted.

export class PlateStoreError extends Error {
  readonly status: number;
  constructor(message: string, status = 400) { super(message); this.status = status; }
}

// OUR_TABLE_PLATES_FILE lets tests use a temporary file. The ignore hint keeps
// Turbopack from tracing the whole project for this runtime-only path.
export function platesFile() {
  return process.env.OUR_TABLE_PLATES_FILE || path.join(/* turbopackIgnore: true */ process.cwd(), ".data", "plates.json");
}

const MAX_PLATES = 500;
const slot = z.enum(["A", "B"]);
const componentId = z.string().regex(/^[a-z0-9-]{1,40}$/);
const short = (max: number) => z.string().trim().min(1).max(max);
const color = z.string().regex(/^(#[0-9a-fA-F]{6}|none)$/);

const snapshotInput = z.object({
  name: short(40).optional(),
  components: z.array(z.object({ id: componentId, label: short(40), source_slot: slot })).min(2).max(5),
  shapes: z.array(z.object({
    component_id: componentId,
    d: z.string().max(3000).regex(/^[MmLlHhVvCcSsQqTtAaZz0-9\s,.\-eE]+$/),
    fill: color,
    stroke: color,
    stroke_width: z.number().min(0).max(12),
    opacity: z.number().min(0).max(1),
  })).min(1).max(220),
  origins: z.array(z.object({ slot, summary: short(400) })).length(2),
  combination_explanation: short(400),
  traces: z.array(z.object({
    id: z.string().max(60),
    listener_slot: slot,
    source_slot: slot,
    component_id: z.string().max(40),
    wording: z.enum(["paraphrase", "quotation"]),
    text: z.string().max(400),
    explanation: z.string().max(400),
  })).max(4),
  motifs: z.array(z.object({ key: z.enum(motifKeys), near_component_id: z.string().max(40), source_slot: slot, reason: z.string().max(120) })).max(3),
  // The MoMA work shown when the plate was kept. Its image may only come from MoMA's own API host.
  moma: z.object({
    objectNumber: short(60), title: short(300), artist: z.string().trim().max(200), date: z.string().trim().max(80),
    classification: z.string().trim().max(80), medium: z.string().trim().max(300),
    thumbnail: z.string().max(400).regex(/^https:\/\/api\.moma\.org\/[^?#\s]+$/).nullable(),
    connection: z.string().trim().max(220),
  }).strict().optional(),
});

export type PlateSnapshotInput = z.input<typeof snapshotInput>;

// Turns a validated plate into the public record. Unknown keys (evidence_quote,
// typed turns, review fields) are dropped by the schema. A quoted trace keeps
// only its explanation: its words are exact participant words, so they stay off disk.
export function toSavedPlate(input: unknown, now = new Date()): SavedPlate {
  const parsed = snapshotInput.safeParse(input);
  if (!parsed.success) throw new PlateStoreError("This plate can't be saved: its shape doesn't match a finished plate.");
  const plate = parsed.data;
  const ids = new Set(plate.components.map((item) => item.id));
  if (ids.size !== plate.components.length) throw new PlateStoreError("This plate can't be saved: two foods share an id.");
  if (!(["A", "B"] as const).every((s) => plate.components.some((item) => item.source_slot === s) && plate.origins.some((origin) => origin.slot === s))) {
    throw new PlateStoreError("This plate can't be saved: it needs both stories.");
  }
  const shapes = plate.shapes.filter((shape) => ids.has(shape.component_id));
  if (!shapes.length) throw new PlateStoreError("This plate can't be saved: it has no drawing.");
  return {
    id: `plate-${randomUUID()}`,
    saved_at: now.toISOString(),
    consent: "both_seats_agreed_on_screen",
    ...(plate.name ? { name: plate.name.replace(/\s+/g, " ") } : {}),
    components: plate.components.map(({ id, label, source_slot }) => ({ id, label, source_slot })),
    shapes,
    origins: (["A", "B"] as const).map((s) => ({ slot: s, summary: plate.origins.find((origin) => origin.slot === s)!.summary })),
    combination_explanation: plate.combination_explanation,
    traces: plate.traces.map((trace) => ({
      id: trace.id, listener_slot: trace.listener_slot, source_slot: trace.source_slot,
      component_id: ids.has(trace.component_id) ? trace.component_id : "",
      wording: "paraphrase" as const,
      text: trace.wording === "quotation" ? "" : trace.text.trim(),
      explanation: trace.explanation.trim(),
    })).filter((trace) => trace.text || trace.explanation),
    motifs: plate.motifs.map((motif) => ({ ...motif, near_component_id: ids.has(motif.near_component_id) ? motif.near_component_id : "" })),
    ...(plate.moma ? { moma: plate.moma } : {}),
  };
}

type Store = { version: 1; plates: SavedPlate[] };

// The persisted format differs from input: exact quotations have already been removed.
const storedPlate = snapshotInput.extend({
  components: z.array(snapshotInput.shape.components.element.strict()).min(2).max(5),
  shapes: z.array(snapshotInput.shape.shapes.element.strict()).min(1).max(220),
  origins: z.array(snapshotInput.shape.origins.element.strict()).length(2),
  motifs: z.array(snapshotInput.shape.motifs.element.strict()).max(3),
  id: z.string().regex(/^plate-[0-9a-f-]{36}$/),
  saved_at: z.iso.datetime({ offset: true }),
  consent: z.literal("both_seats_agreed_on_screen"),
  traces: z.array(snapshotInput.shape.traces.element.extend({ wording: z.literal("paraphrase") }).strict()).max(4),
}).strict().superRefine((plate, context) => {
  const ids = new Set(plate.components.map((component) => component.id));
  const seats = ["A", "B"] as const;
  if (ids.size !== plate.components.length || !seats.every((seat) =>
    plate.components.some((component) => component.source_slot === seat) && plate.origins.some((origin) => origin.slot === seat)) ||
    plate.shapes.some((shape) => !ids.has(shape.component_id)) ||
    plate.traces.some((trace) => trace.listener_slot === trace.source_slot || (trace.component_id !== "" && !ids.has(trace.component_id))) ||
    plate.motifs.some((motif) => motif.near_component_id !== "" && !ids.has(motif.near_component_id))) {
    context.addIssue({ code: "custom", message: "Invalid saved-plate relationships." });
  }
});

function validStore(value: unknown): value is Store {
  if (!value || typeof value !== "object") return false;
  const store = value as Store;
  if (store.version !== 1 || !Array.isArray(store.plates) || store.plates.length > MAX_PLATES) return false;
  const ids = new Set<string>();
  return store.plates.every((plate) => {
    if (!storedPlate.safeParse(plate).success || ids.has(plate.id)) return false;
    ids.add(plate.id);
    return true;
  });
}

function load(): Store {
  let text: string;
  try { text = readFileSync(/* turbopackIgnore: true */ platesFile(), "utf8"); } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { version: 1, plates: [] };
    throw new PlateStoreError("The saved plates file couldn't be read.", 500);
  }
  try {
    const parsed = JSON.parse(text) as Store;
    if (validStore(parsed)) return parsed;
  } catch { /* fall through */ }
  // Never overwrite a file we can't read: that would silently drop other pairs' plates.
  throw new PlateStoreError("The saved plates file is damaged. Saving is paused until it is checked.", 500);
}

function write(store: Store) {
  const file = platesFile();
  mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  writeFileSync(temp, JSON.stringify(store, null, 2));
  renameSync(temp, file);
}

// Hash only the normalized public snapshot, excluding generated identity and time.
export function plateFingerprint(plate: SavedPlate) {
  return createHash("sha256").update(JSON.stringify({ ...plate, id: undefined, saved_at: undefined })).digest("hex");
}

export function savePlate(input: unknown, now = new Date(), identity?: string): SavedPlate {
  const key = identity === undefined ? undefined : contributionId(identity);
  const plate = toSavedPlate(input, now);
  const fingerprint = plateFingerprint(plate);
  return lockedStore(() => {
    const store = load() as ContributionStore;
    validateContributions(store.contributions);
    const previous = key ? store.contributions?.[key] : undefined;
    if (previous) {
      if (previous.fingerprint !== fingerprint) throw new PlateStoreError("This contribution id was used for a different plate.", 409);
      const existing = store.plates.find((item) => item.id === previous.plate_id);
      if (!existing) throw new PlateStoreError("This contribution was removed from the table.", 410);
      return existing;
    }
    if (store.plates.length >= MAX_PLATES) throw new PlateStoreError("The table is full. An operator needs to remove older plates first.", 507);
    store.plates.push(plate);
    if (key) store.contributions = { ...store.contributions, [key]: { plate_id: plate.id, fingerprint } };
    write(store);
    return plate;
  });
}

// Newest first.
export function listPlates(): SavedPlate[] {
  return [...load().plates].sort((a, b) => b.saved_at.localeCompare(a.saved_at));
}

export function deletePlate(id: string): boolean {
  if (!/^plate-[0-9a-f-]{36}$/.test(id)) throw new PlateStoreError("That isn't a saved plate id.");
  return lockedStore(() => {
    const store = load();
    const remaining = store.plates.filter((plate) => plate.id !== id);
    if (remaining.length === store.plates.length) return false;
    // Keep contribution tombstones so retrying a removed contribution cannot recreate it.
    write({ ...store, plates: remaining });
    return true;
  });
}

type Contribution = { plate_id: string; fingerprint: string };
type ContributionStore = Store & { contributions?: Record<string, Contribution> };

function validateContributions(value: unknown) {
  if (value === undefined) return;
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.entries(value).some(([id, entry]) =>
    !/^contribution-[a-z0-9-]{8,80}$/.test(id) || !entry || !/^plate-[0-9a-f-]{36}$/.test(entry.plate_id) || !/^[0-9a-f]{64}$/.test(entry.fingerprint))) {
    throw new PlateStoreError("The saved contribution index is damaged. Saving is paused until it is checked.", 500);
  }
}

export function contributionId(value: unknown): string {
  if (typeof value !== "string" || !/^contribution-[a-z0-9-]{8,80}$/.test(value)) throw new PlateStoreError("Saving needs this encounter's contribution id.");
  return value;
}

function lockedStore<T>(work: () => T): T {
  return withFileLock(`${platesFile()}.lock`, work, {
    waitMs: 2000,
    busy: () => new PlateStoreError("The saved plates file is busy. Try again.", 503),
  });
}
