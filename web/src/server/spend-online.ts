import { db, onlineStore } from "./db.ts";

// Claude spending that survives restarts. The ledger file lives on the host's temporary disk, which
// is wiped on every deploy and every restart, so on its own the $1.50 limit would start again from
// zero each time. When the online copy has a database, every settled cost is also written there, and
// what earlier runs spent is added to this run's ledger. Costs and route names only, never story text.

let carried: Promise<number> | null = null;

// What earlier runs of the server spent. Read once per run, before this run records anything, so a
// cost is never counted twice. A failed read is retried on the next call.
export function carriedSpend(): Promise<number> {
  if (!onlineStore()) return Promise.resolve(0);
  if (!carried) {
    carried = (async () => {
      const pool = await db();
      const result = await pool.query<{ total: number }>("select coalesce(sum(amount), 0)::float8 as total from said_spend");
      const total = Number(result.rows[0]?.total ?? 0);
      if (!Number.isFinite(total) || total < 0) throw new Error("Invalid spending total.");
      return total;
    })().catch((error) => { carried = null; throw error; });
  }
  return carried;
}

export async function recordSpend(id: string, route: string, amount: number) {
  if (!onlineStore() || !(amount > 0)) return;
  const pool = await db();
  await pool.query("insert into said_spend (id, route, amount) values ($1, $2, $3) on conflict (id) do nothing", [id, route.slice(0, 80), amount]);
}

// For tests.
export function resetCarriedSpend() { carried = null; }
