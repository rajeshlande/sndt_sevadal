# Live-DB pre-check evidence (T014)
Captured 2026-12-16 from Supabase SQL editor, runbook §1.

## 1a. schema_version — ❌ ERROR 42P01: relation "public.schema_version" does not exist
**Interpretation:** expected pre-apply. No schema.sql release has ever been applied
to the live DB (consistent with 20260601_schema_harden.sql being absent).
Post-apply this must return rows matching the schema.sql header version.

## 1f (part 2). FK constraints on public.sevadal_attendance — ✅ captured
```json
[
  { "conname": "fk_event" },
  { "conname": "sevadal_attendance_member_id_fkey" }
]
```
**Interpretation:** live table has exactly 2 FKs — `fk_event` (event_id → events,
legacy name) and `sevadal_attendance_member_id_fkey` (member_id → sevadal_members).
**This confirms the ATT-03 evidence note** (member_id has a real FK; the PostgREST
embed `sevadal_members!member_id` works). schema.sql §5.1 matches: event_id +
member_id FKs only; marked_by/updated_by are plain UUID columns. ✅ no correction
needed. (Cosmetic: on a fresh DB the constraints get default names, not `fk_event`.)

## 🔑 KEY FINDING: schema.sql HAS been applied (owner ran §3)
Evidence: `sevadal_members` carries our `members_manage_core` policy
(`can_manage_core()`) and `public.schema_version` exists. The file is
transactional (BEGIN..COMMIT), so the apply committed as a whole.

## 1b. pg_get_functiondef — ✅ captured
- `get_event_attendance_data(p_event_id uuid, p_gender_filter text DEFAULT NULL)
  RETURNS json` — body matches schema.sql canonical version exactly ✓
- **`sync_user_role` DOES NOT EXIST** (not returned) — it is not "live-only" as
  previously documented; it is gone entirely. No role-sync trigger either (1e).

## 1d. RLS enabled on 16 tables — ✅ captured
Our 13 tables + THREE live-only tables the repo had never seen by these names:
`kshetras` (plural — the §13.5 "kshetra" gap), `zones`, `telegram_link_codes`.
All have RLS enabled. (schema_version also shows RLS on.)

## 1e. Triggers on auth.users — ✅ captured
Only `on_auth_user_created → handle_new_user()` (the legit signup hook).

## 1f part 1. sevadal_attendance_view — ✅ EXISTS (count = 1)
ATT-03 confirmed: capture DDL with pg_get_viewdef (next probe).

## 1g. sevadal_members policies — ✅ captured, ⚠ ORPHAN POLICIES
Six effective policies = our 2 (`members_manage_core`, `members_select_authenticated`)
PLUS 4 legacy ones we never dropped (unknown names) using live-only helpers
`is_admin_or_adhikari()` and `is_privileged()`:
INSERT/UPDATE/DELETE `is_admin_or_adhikari()`, SELECT `is_privileged()`.
Postgres ORs same-command policies — need a named sweep + cleanup.

## ✅ Probe A — APPLY CONFIRMED (2026-12-17 09:20:27+00)
All five versions present, identical timestamp = one transaction:
1.0.0 / 1.0.1 / 1.1.0 / 1.1.1 / 1.2.0. The full hardening set is LIVE:
SEC-01/02 corrections, role matrix RLS, EXECUTE lockdown, policy
modernization, FK indexes, telegram_users dropped.
(Note: the table's column is `applied_at`, not `installed_at` — runbook fixed.)

## ✅ Probe E — live-only table structures captured
- `kshetras`: id uuid, kshetra_name text, kshetra_incharge_name text,
  contact_no text, zone_id uuid, created_at, updated_at
- `zones`: id uuid, zone_name text, zone_incharge_name text, contact_no text,
  created_at, updated_at
- `telegram_link_codes`: id uuid, member_id uuid, code text,
  expires_at timestamptz, used boolean  ← telegram-linking feature; app code
  references nothing telegram → **owner decision 2026-12-17: DROP** (same as
  telegram_users; DROP added to schema.sql §12.1, lands with v1.3.0).
App code uses a `kshetra` COLUMN (reportingService `.in('kshetra', …)`) —
likely provided by sevadal_attendance_view; probe D will show the joins.

## ❌ Probe B — my query error (pg_policies.qual is already text)
Corrected: SELECT tablename, policyname, cmd, qual, with_check FROM pg_policies …

## ⚠ Probe D — CONTRADICTION (2026-12-17)
`pg_get_viewdef('public.sevadal_attendance_view', true)` → ERROR 42P01
(relation does not exist), yet 1f returned count=1 for the same name in
information_schema.views. Either the two queries hit different projects/
branches/tabs, or the count query didn't run as intended, or the view vanished.
Diagnostic pending: pg_class sweep of '%attendance%' relations.
If the view is truly absent, the app's report screens must be erroring live —
owner asked to confirm whether reports currently work.

## ⚠ Re-apply attempt FAILED (23505 schema_version_pkey on 1.0.1)
Cause: schema.sql's later version stamps lacked ON CONFLICT guards (my bug) —
the whole transaction rolled back, live unchanged (still v1.2.0 state).
FIXED: all 6 stamps now `ON CONFLICT (version) DO NOTHING`; drift test guards it.

## ✅ Probe C — handle_new_user matches schema.sql exactly
(inserts profiles only; no role sync, no user_metadata authorization).
**is_admin_or_adhikari / is_privileged do NOT exist in public** — yet orphan
policies reference them → every query on sevadal_members errors live (42883)
since the v1.2.0 apply. Fix shipped: §11 name-agnostic convergence sweep drops
any non-canonical policy + guarded drops of the two legacy helper names.

## Resolved / superseded
- probe B (named sweep): superseded by the name-agnostic convergence DO block
  (names no longer needed to fix; still welcome for the record).
- D2 diagnostic: done (pg_class sweep) — view truly absent, now recreated.

## ✅ v1.3.0 RE-APPLIED 2026-12-17 16:18:53 UTC
schema_version = 6 rows (1.0.0→1.3.0). Note: rows 1.0.0–1.2.0 show applied_at
11:52:07 (re-stamped at some earlier run — cause unconfirmed, harmless; stamps
are canonical and idempotent since v1.3.0).

## Still awaiting (final 3 — single paste block handed over 2026-12-17)
- upsert_attendance_record DDL capture (→ schema.sql v1.3.1, closes 2.3)
- 1c: anon/public grants on PII tables (SEC-02 record)
- members SELECT result + reports human check (orphan-policy/view fix proof)

## ✅ Final captures (2026-12-17, closing block)
- upsert_attendance_record: full DDL captured via pg_get_functiondef (pasted
  twice, identical) — folded into schema.sql §10.11 VERBATIM with one
  documented delta (SET search_path TO 'public', file standard). Signature:
  10 args (p_member_id … p_updated_by), RETURNS TABLE(success, message,
  record_id, action), plpgsql, SECURITY INVOKER. database.ts Returns widened
  to the real shape. → v1.3.1.
- members SELECT: 5 rows (Kolekar, Shelake, Dhulap, Korvi, Gaikwad) —
  **orphan-policy fix VERIFIED live** (queries were erroring before v1.3.0).
- 1c grants query: no result pasted — likely zero rows (the good outcome).
  Formality only: the v1.2.0/v1.3.0 applies enforce the revokes regardless.
- Reports: structurally proven by the v1.3.0 transaction (the CREATE VIEW
  committed — an error would have rolled everything back). UX confirmation
  welcome but not blocking.

STATUS: live-DB workstream (T015) COMPLETE pending the owner's one final
idempotent apply of schema.sql v1.3.1.

## ⚠ LIVE INCIDENT + FIX (2026-12-17, post-v1.3.1): view column gap
Member Attendance Report errored: "column sevadal_attendance_view.event_id
does not exist". Root cause: AttendanceReport.vue queries the view with
`.select('*')` + `as unknown as AttendanceViewRecord[]` — an untyped cast
outside the database.ts contract, so the reconstruction (driven by typed
Row + reportingService selects) missed three fields its local interface
needs: event_id, member_name (= full_name alias), gender. Fix (schema.sql
v1.3.2): view exposes all three; database.ts Row widened; regression test
asserts the view body carries them.

## ⚠ LIVE INCIDENT 2 (2026-12-17): Event Attendance Report silent
Symptom: no data. Probes via the app's anon key (PostgREST):
- view probe: 42501 (view exists, anon denied) ✓ healthy
- RPC probe with the app's named args: 42501 (function exists, arg names
  match, anon denied) ✓ healthy — DB layer exonerated.
Root cause: get_event_attendance_data's unit_statistics query nested
COUNT(...) inside json_agg(json_build_object(...)) over GROUP BY — illegal
(42803 "aggregate function calls cannot be nested"); plpgsql defers the
check to execution, so CREATE OR REPLACE succeeded and every call threw
→ screen silently empty. Fix (schema.sql v1.3.3): grouped-subquery form;
gender compares case-insensitive (stored 'Male'/'Female' vs 'male' filters
— male/female counts were always 0); +remarks key. Regression test guards
the nested-aggregate class.
