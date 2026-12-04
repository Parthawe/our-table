# Saving kept plates online (Supabase)

With a database, the online table (saidoverdinner.com) saves a plate both people keep, adds it to the
earlier plates later pairs see, and gives its QR code a link that lasts. Without one, the site keeps only
the dish's picture and name for seven days, and a restart clears them.

The code reads one setting, `DATABASE_URL`. Its tables (`said_plates`, `said_keepsakes`) are created on
first use, with row level security on, so Supabase's public API can't read them.

## Steps (Parth)

1. At supabase.com, create a project. Pick a region close to the Render service. Choose a database
   password and keep it in your password manager.
2. In the project, open **Connect** and copy the **Session pooler** connection string (port 5432). Render
   can't reach the direct connection, which is IPv6 only. Put your password in place of `[YOUR-PASSWORD]`.
3. In Render, open the `our-table` service → **Environment** → add `DATABASE_URL` with that string → save.
   Render redeploys.
4. Optional: in Supabase's database settings, download the SSL certificate and add its text in Render as
   `DATABASE_CA`, so the database's certificate is checked too. Without it the connection is encrypted but
   the certificate isn't verified.
5. Check: https://saidoverdinner.com/api/live/status shows `"saves":true`.

The connection string contains the password: never paste it into chat, Git, a shared doc or the code.

## Running it

- What is saved: the public plate fields (name, foods, drawing, the one-line summaries, the why), the
  dish picture, and when. No transcripts, typed turns or exact quotations (`toSavedPlate`).
- At most 300 plates; past that the oldest goes, with its picture.
- To remove a plate: Supabase → Table Editor → `said_plates` → delete its row. Its picture goes with it.
- Supabase's free plan has limits and may pause an idle project; check its current terms.

## Tested

`src/server/online-store.test.ts` runs against a real Postgres when `TEST_DATABASE_URL` is set (skipped
otherwise). On December 4 it passed against a local Postgres 17, and the full keep flow (status, save,
picture, phone page, image, gallery) worked on a local copy in online mode. Not yet run against Supabase.
