# supabase/ — configuration only

The database schema **lives in [`../schema.sql`](../schema.sql)** — a single,
versioned, idempotent file that is the source of truth for all tables,
functions, triggers, RLS policies and grants.

- This folder previously held `migrations/` (17 files); they were consolidated
  into `schema.sql` v1.0.0 on 2026-12-16 and removed. See §13 of `schema.sql`
  for the full mapping of old migrations to the new file.
- To change the schema: edit `../schema.sql`, bump its version (header +
  `public.schema_version` row), and apply it to the database.
- `config.toml` is the standard Supabase CLI project config (local dev).
- `.temp/` is CLI state — gitignored, never commit it.
