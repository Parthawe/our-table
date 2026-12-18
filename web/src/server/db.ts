import pg from "pg";
import { hostedLive } from "./public-mode.ts";

// The online copy's database (Postgres, e.g. Supabase). DATABASE_URL is set in the host's settings and
// never committed. Without it the online copy keeps plates the old way (picture and name on the host's
// temporary disk, seven days). The table computer never uses it: its plates stay in a local file.
//
// Supabase: use the Session pooler connection string (Render's network is IPv4; the direct address is
// IPv6 only). Connections are encrypted. Set DATABASE_CA to Supabase's CA certificate (PEM) to also
// verify the server's certificate; without it the certificate isn't checked.

export const databaseConfigured = () => !!process.env.DATABASE_URL?.trim();
// Plates a pair keeps online go to the database.
export const onlineStore = () => hostedLive() && databaseConfigured();

let pool: pg.Pool | null = null;
let ready: Promise<void> | null = null;

function connection() {
  const url = new URL(process.env.DATABASE_URL!.trim());
  // pg reads sslmode from the URL and lets it override the ssl option below, so it's removed here.
  for (const key of ["sslmode", "sslrootcert", "sslcert", "sslkey"]) url.searchParams.delete(key);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  const ca = process.env.DATABASE_CA?.trim();
  return {
    connectionString: url.toString(),
    ssl: local ? false : ca ? { ca, rejectUnauthorized: true } : { rejectUnauthorized: false },
    max: 3,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 8_000,
  };
}

// Tables are created on first use. Row level security is on with no policies, so Supabase's public
// REST API can't read them; this server connects as the tables' owner, which it doesn't apply to.
const schema = `
create table if not exists said_plates (
  id text primary key,
  saved_at timestamptz not null,
  plate jsonb not null,
  contribution_id text unique,
  fingerprint text not null
);
create index if not exists said_plates_saved_at on said_plates (saved_at desc);
create table if not exists said_keepsakes (
  code text primary key,
  plate_id text not null references said_plates (id) on delete cascade,
  png bytea not null,
  saved_at timestamptz not null default now()
);
create index if not exists said_keepsakes_plate on said_keepsakes (plate_id);
create table if not exists said_spend (
  id text primary key,
  at timestamptz not null default now(),
  route text not null,
  amount double precision not null check (amount >= 0)
);
alter table said_plates enable row level security;
alter table said_keepsakes enable row level security;
alter table said_spend enable row level security;`;

export async function db(): Promise<pg.Pool> {
  if (!pool) {
    pool = new pg.Pool(connection());
    // An idle client that drops (the pooler restarts) must not crash the server.
    pool.on("error", (error) => console.error("Database connection dropped:", error.name));
  }
  if (!ready) ready = pool.query(schema).then(() => undefined).catch((error) => { ready = null; throw error; });
  await ready;
  return pool;
}

// For tests: close the pool so the process can exit.
export async function closeDb() {
  const current = pool;
  pool = null; ready = null;
  await current?.end();
}
