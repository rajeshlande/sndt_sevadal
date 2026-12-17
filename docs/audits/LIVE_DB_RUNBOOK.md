# Live Database Runbook — schema.sql corrections

**Status:** owner-blocked (T014–T016). Apply only against a **snapshot/backup**
of the live Supabase project. All steps are idempotent; re-running is safe.

**Artifact:** `schema.sql` (repo root, versioned). Check the header `Version:`
and the `public.schema_version` table before and after applying.

---

## 0. Why this runbook exists

The consolidated `schema.sql` incorporates two **security corrections**
(SEC-01, SEC-02) and one **functional fix** (canonical `get_event_attendance_data`)
that are documented but NOT yet applied to the live database. The live DB still
contains the broken 2026-02-03 trigger (`check_admin_permission()` raising for
everyone) and historical anon grants on PII tables.

The last consolidating migration `20260601_schema_harden.sql` is **NOT applied
live** (no matching entry in `public.schema_version`) — applying this runbook
covers the same ground.

## 1. Pre-flight (evidence capture — task T014)

Run these read-only queries in the Supabase SQL editor (or psql) and **save the
output** to `docs/audits/evidence/` before changing anything:

```sql
-- 1a. Current schema version (table is absent until the first apply — NULL is OK)
SELECT to_regclass('public.schema_version') AS schema_version_table;
-- Only after the apply (skip for now if the above prints NULL):
-- SELECT * FROM public.schema_version ORDER BY applied_at;

-- 1b. Current DDL of the security-definer functions (compare with schema.sql §10)
SELECT pg_get_functiondef(oid) FROM pg_proc
WHERE proname IN ('sync_user_role', 'get_event_attendance_data')
  AND pronamespace = 'public'::regnamespace;

-- 1c. SEC-02 — grants on PII tables (expect stray anon rows before fix)
SELECT grantee, table_schema, table_name, privilege_type
FROM information_schema.role_table_grants
WHERE table_name IN ('id_cards', 'id_card_transactions', 'sevadal_attendance', 'telegram_users')
  AND grantee IN ('anon', 'public')
ORDER BY 1, 3, 4;

-- 1d. SEC-04 — RLS status of every public table (flag any = false)
SELECT relname, relrowsecurity, relforcerowsecurity
FROM pg_class
WHERE relnamespace = 'public'::regnamespace AND relkind = 'r'
ORDER BY 1;

-- 1e. H-08 — naked auth.users reference in triggers
SELECT tgname, pg_get_triggerdef(oid) FROM pg_trigger
WHERE NOT tgisinternal
  AND pg_get_triggerdef(oid) LIKE '%auth.users%';

-- 1f. Duplicate live objects that schema.sql does NOT own
--     (ATT-03: sevadal_attendance_view; FK gaps — telegram_users is dropped)
SELECT count(*) FROM information_schema.views
WHERE table_schema='public' AND table_name='sevadal_attendance_view';
SELECT conname FROM pg_constraint
WHERE conrelid = 'public.sevadal_attendance'::regclass AND contype = 'f';
```

## 2. Snapshot

Supabase Dashboard → Database → Backups → **Create a backup** (or `pg_dump -Fc`
of the project). Do not proceed without one.

## 3. Apply

Paste the full contents of `schema.sql` into the Supabase SQL editor and run it
in one session. The file is idempotent (`CREATE … IF NOT EXISTS`,
`CREATE OR REPLACE`, guarded `DO $$ … $$` blocks). Expected highlights:

- `sync_user_role()` is **NOT** replaced — schema.sql does not define it
  (skills audit SB-F). It stays live-only alongside `upsert_attendance_record`;
  capture both in §1 evidence (query 1b) and decide in T015 whether to fix or
  drop it (if it reads `raw_user_meta_data` for roles, that is an unsafe
  authorization source per Supabase guidance).
- Anon privileges on `id_cards`, `id_card_transactions`, `sevadal_attendance`,
  `telegram_users` are revoked (SEC-02), and `telegram_users` is dropped
  (§12.1 — removed as unused).
- `get_event_attendance_data` exists in exactly one, corrected definition.
- `all_attendance` is recreated `WITH (security_invoker = true)` (H-03).
- `schema_version` gains a row matching the file header version.

## 4. Post-apply verification (task T015)

Re-run every query from §1 and **diff against the pre-flight output**:

| Check | Expected after apply |
|-------|----------------------|
| 1b `sync_user_role` DDL | role allow-list, no `IS NOT NULL OR` tautology |
| 1c grants on PII tables | zero rows for `anon`/`public` (except `public` where explicitly granted) |
| 1d RLS | unchanged except any H-04 additions made deliberately |
| 1e triggers | same set (FK to `auth.users` remains — known pre-existing drift, §13.2) |

Then a **smoke test** with a real login (task T016):

1. Sign in as a non-admin user → `sync_user_role` fires on token refresh
   without error (the old broken trigger raises for everyone).
2. Open the Attendance Report for one event → rows render (canonical
   `get_event_attendance_data` works).
3. Mark one attendance record end-to-end → `upsert_attendance_record` returns
   `{message, action}` (unchanged live-only function, §13.6).
4. Admin-only screens still gated (role check effective).

## 5. Rollback

If anything fails: restore the §2 snapshot (Supabase Dashboard → Backups →
Restore), then re-run §1 to confirm the original state and file the failure in
`IMPROVEMENT_PLAN.md`.

## 6. Unresolved owner decisions (do NOT guess)

- **Role matrix (2.7):** `sevadal_adhikari` and `moderator` duties need owner
  sign-off before encoding into schema.sql §11 (T017–T019). Until then the
  live three-role model (`admin`/`moderator`/`user`) stays authoritative.
- **`sevadal_attendance_view` FKs** (ATT-03): the drift fix would break
  `db/sevadal-attendance.ts:222` which orders by `event_date` — coordinate with
  a code change.
- ~~**`telegram_users` table** (FU-02)~~ **RESOLVED 2026-12-16:** removed as
  unused (owner decision). No app code referenced it; schema.sql §12.1 drops it
  on apply. Future telegram-bot spec (002) defines its own storage.
- **`get_event_attendance` prune decision:** kept in schema.sql for parity with
  the live DB; if the client-side legacy caller is removed, drop it in both
  files together (the drift test enforces parity).

## 7. Open question found during role-matrix encoding (v1.1.0)

The **public registration page** (`/register-sevadal`, `requiresAuth: false`)
inserts directly into `public.sevadal_members`. Under schema.sql policies
(baseline authenticated-only, and the new matrix: manage = admin/adhikari) an
**anonymous insert is denied**. While running §1, also capture:

```sql
-- 1g. Does the live DB allow anonymous member registration?
SELECT cmd, qual, with_check FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'sevadal_members';
```

If the live DB has a permissive anon INSERT policy, decide: (a) require login
for registration, or (b) add a hardened `register_member()` SECURITY DEFINER
RPC with validation. Do not loosen the table policy for anon.
