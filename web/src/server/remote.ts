// The phone remote: a phone sends "next", "back" or "pause" to a screen showing /present or /replay.
// The screen makes a random room code and shows it as a QR code; the phone posts to that room, and
// the screen asks for anything new about twice a second. Kept in this server's memory only (rooms
// last two hours; a restart forgets them), and nothing about either device is stored.

export const REMOTE_COMMANDS = ["next", "back", "pause"] as const;
export type RemoteCommand = (typeof REMOTE_COMMANDS)[number];
export const roomPattern = /^[a-z0-9]{6}$/;

type Room = { seq: number; touched: number; items: { seq: number; cmd: RemoteCommand }[]; phoneAt: number };
const rooms = new Map<string, Room>();
const ROOM_MS = 2 * 60 * 60 * 1000;
const MAX_ROOMS = 200;
const KEEP = 20;

// Only a screen opens a room. A room in use moves to the back of the map, so when the map is full the
// least recently used room goes, never one a screen is still polling twice a second.
function room(code: string, now: number, open: boolean): Room | null {
  for (const [key, value] of rooms) if (now - value.touched > ROOM_MS) rooms.delete(key);
  let found = rooms.get(code);
  if (found) rooms.delete(code);
  else if (!open) return null;
  else {
    if (rooms.size >= MAX_ROOMS) rooms.delete(rooms.keys().next().value!);
    found = { seq: 0, touched: now, items: [], phoneAt: 0 };
  }
  found.touched = now;
  rooms.set(code, found);
  return found;
}

// From the phone. Returns the command's number, or null for a bad or unopened room, or a bad command.
export function sendRemote(code: unknown, cmd: unknown, now = Date.now()): number | null {
  if (typeof code !== "string" || !roomPattern.test(code)) return null;
  if (typeof cmd !== "string" || !(REMOTE_COMMANDS as readonly string[]).includes(cmd)) return null;
  const target = room(code, now, false);
  if (!target) return null;
  target.seq += 1;
  target.phoneAt = now;
  target.items = [...target.items, { seq: target.seq, cmd: cmd as RemoteCommand }].slice(-KEEP);
  return target.seq;
}

// The phone says hello when it opens, so the screen can hide its QR code.
export function greetRemote(code: unknown, now = Date.now()): boolean {
  if (typeof code !== "string" || !roomPattern.test(code)) return false;
  const target = room(code, now, false);
  if (!target) return false;
  target.phoneAt = now;
  return true;
}

// For the screen: commands after `after`, and whether a phone has been seen in the last minute.
export function readRemote(code: unknown, after: unknown, now = Date.now()) {
  if (typeof code !== "string" || !roomPattern.test(code)) return null;
  const target = room(code, now, true)!;
  const from = typeof after === "string" && /^\d{1,9}$/.test(after) ? Number(after) : 0;
  return { seq: target.seq, items: target.items.filter((item) => item.seq > from), phone: now - target.phoneAt < 60_000 };
}
