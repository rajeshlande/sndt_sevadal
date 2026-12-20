# IMPROVEMENT PLAN — Sevadal Attendance

**Created:** 2026-12-16 · **Sources:** Cloudflare security audit (`/home/user/audits/REPORT.md`), Impeccable design audit (`docs/audits/DESIGN_AUDIT.md`), schema consolidation (`schema.sql`), dependency review.
**Ordering:** low → high complexity. **Status:** ✅ complete · ⏳ pending · 🔄 in progress.
**How to use:** every work item updates its checkbox here; this file is the single tracker.
**Last updated:** 2026-12-16 (round 2 — TS 135→0, lazy-loading, security_invoker, validation docs)

---

## Tier 0 — Completed in this session ✅

| # | Item | Status |
|---|---|---|
| 0.1 | Dependency audit: all 32 packages updated to newest compatible versions (16 upgrades incl. vue-router 5.7, vuetify 4.4, vite 8.4, supabase-js 2.120, supabase CLI 3.6) | ✅ |
| 0.2 | TypeScript toolchain repaired: TS 7 breaks vue-tsc 3.x (ecosystem-wide) → pinned `typescript ~6.0.3` + `vue-tsc ^3.4.1` (newest working pair; typecheck parity verified: 135 pre-existing errors, no regressions) | ✅ |
| 0.3 | Removed stale `vite.config.js`/`vite.config.d.ts` that silently shadowed `vite.config.ts`; added server/preview host config | ✅ |
| 0.4 | **schema.sql v1.0.0** created: single source of truth, idempotent, versioned (`schema_version` table + changelog header + §13 consolidation notes) | ✅ |
| 0.5 | 17 migration files folded in and deleted (`supabase/migrations/` removed) | ✅ |
| 0.6 | Schema corrections: SEC-01 dead role check fixed; SEC-02 anon PII grants revoked; `get_event_attendance_with_units` un-broken; broken/undated SQL variants excluded and documented | ✅ |
| 0.7 | Security audit (4 vulns, 8 hardening, 5 debt items) → artifacts in `/home/user/audits/` | ✅ |
| 0.8 | Design audit (detector clean; P1–P3 findings) → `docs/audits/DESIGN_AUDIT.md` | ✅ |
| 0.9 | SEC-03: `.env` + `supabase/.temp/*` untracked from git (removal staged) | ✅ (commit pending) |
| 0.10 | schema.sql validated: top-level parse (Postgres parser), balanced function bodies, structure checks (no local PG server available for full apply test — see 2.1) | ✅ |

---

## Tier 1 — LOW complexity (quick wins) ⏳

| # | Item | Status |
|---|---|---|
| 1.1 | Commit all pending changes (deps, schema.sql, audit docs, secret removal) | ✅ checkpoint commit 2026-12-16 (further work → follow-up commits) |
| 1.2 | Align Node versions: `.nvmrc` = 22 but `engines.node >=20.19` → set engines to `>=22` (H-07) | ✅ |
| 1.3 | Add `.env.example` with placeholder values documenting `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_APP_TITLE`, `VITE_APP_DESCRIPTION` | ✅ |
| 1.4 | Purge build artifacts from git (`tsconfig*.tsbuildinfo`) and ignore them | ✅ |
| 1.5 | README: document the schema.sql workflow (apply, versioning policy, where audits live) | ✅ |
| 1.6 | Add `supabase/README.md` note pointing to `../schema.sql` as source of truth (replaces migrations/) | ✅ |
| 1.7 | Prune dead RPC `get_event_attendance` from schema.sql (unused by app) — or document why kept | ✅ (documented; keep-or-prune in backlog) |
| 1.8 | Design quick wins: alt/aria audit of top-5 views (Dashboard, Attendance, QR, Events, Members) | ✅ (spot check clean: buttons labelled, no alt-less images; full pass stays at 3.1) |

## Tier 2 — MEDIUM complexity ⏳

| # | Item | Status |
|---|---|---|
| 2.1 | **Apply schema.sql to the live DB** (fixes SEC-01/SEC-02 live) and run `NEEDS-VALIDATION.md` §1–§6 queries | ✅ applied 2026-12-17 (v1.0.0→v1.3.0, evidence in docs/audits/evidence/) |
| 2.2 | Validate reconstructed legacy DDL (users/units/sevadal_members/sevadal_attendance) against live DB; correct schema.sql (NEEDS-VALIDATION §2) | ✅ attendance FKs + handle_new_user confirmed; zones/kshetras/view captured from live |
| 2.3 | Capture `upsert_attendance_record` into schema.sql §10.11 (NEEDS-VALIDATION §3) | ✅ captured verbatim 2026-12-17 (v1.3.1; +SET search_path delta) |
| 2.4 | Add missing `kshetra` / `sevadal_attendance_view` / `upsert_attendance_record` DDL to schema.sql once confirmed (NEEDS-VALIDATION §3/§5) — `telegram_users`/`telegram_link_codes` dropped as unused | ✅ zones/kshetras + sevadal_attendance_view recreated (v1.3.0); upsert capture → 2.3 |
| 2.5 | Fix 135 TypeScript errors via generated Supabase `Database` types (design audit P1) | ✅ **135 → 0** — hand-written `src/types/database.ts` from schema.sql; also fixed `supabase.ts` singleton typing + 3 real code bugs (Date→string, null-vs-undefined updates). Follow-up: strictness pass to mirror exact DDL nullability | 
| 2.6 | Performance: action-time dynamic imports for exceljs / jspdf / html2canvas (design audit P1) | ✅ exceljs (BulkUpload) + jspdf/jspdf-autotable (3 files) now load at action time; html2canvas already dynamic | 
| 2.7 | Role-based RLS tightening (H-01): role matrix for events / members / id_cards (admin vs adhikari vs moderator) | ✅ owner-approved matrix encoded (schema.sql v1.1.0 §10.0/§11); needs live apply (2.1) |
| 2.8 | `security_invoker = true` on `all_attendance` view (H-03) | ✅ |
| 2.9 | QR credential scoping (H-06): restrict who can read `qr_code` columns, or sign QR payloads | ⏳ |
| 2.10 | UX inventory: empty/loading/error states per view, standardize via GlobalMessage (design audit P2) | ✅ inventory + 12/12 `alert()` → GlobalMessage; empty-state adoption = backlog |
| 2.11 | schema.sql version bump discipline test: make a sample change end-to-end (edit → bump → schema_version row) | ✅ v1.0.0 → v1.0.1 (security_invoker) with changelog + `schema_version` rows; drift test guards parity |

## Tier 3 — HIGH complexity (structural) ⏳

| # | Item | Status |
|---|---|---|
| 3.1 | Full accessibility remediation: keyboard nav, focus traps in dialogs/QR scanner, contrast, screen reader — incl. rendered-page scan (`impeccable detect http://…`) when Chrome available (design audit P2) | ⏳ |
| 3.2 | Test infrastructure: vitest unit tests + supabase local integration tests + CI workflow (none exists today) | ✅ vitest 38 tests (schema-drift/QR/id-card rules) + `.github/workflows/ci.yml`; supabase-local integration = backlog |
| 3.3 | Security regression pipeline: `impeccable detect --github` in CI + Dependabot/Renovate guardrails (pin `typescript <7` until vue-tsc 4) | ✅ CI Gate D + `.github/dependabot.yml` (TS major-bump ignore documented) |
| 3.4 | Design system extraction: centralize tokens, dark-mode coverage (design audit P3) | ✅ `src/styles/tokens.ts` + `tokens.css`; Vuetify light/dark themes consume tokens |
| 3.5 | i18n structure for mixed Marathi/Hindi/English copy (design audit P3) | ✅ vue-i18n + `src/locales/{en,mr,hi}.json` + app-bar switcher (persisted); full copy migration = backlog |
| 3.6 | Telegram bot (per `telegrambot.md`) built server-side with service-role + webhook secret (H-05) | ⏳ |
| 3.7 | When vue-tsc 4 ships: upgrade to TypeScript 7 (native compiler) and drop the ~6.0.3 pin | ⏳ |

---

## Backlog / decisions needed from owner
- [ ] Confirm whether QR codes should remain readable by all authenticated users (H-06 trade-off: scanner UX vs credential secrecy)
- [ ] Decide on git history purge for SEC-03 (optional; key rotation not strictly needed for anon key)
- [ ] Decide fate of `get_event_attendance` RPC (keep vs prune)
- [ ] Approve role matrix draft for RLS tightening (2.7) before implementation

## Spec-Kit quality-hardening sprint (specs/001-quality-hardening)

Executed via github/spec-kit SDD (spec → plan → research → tasks → implement →
converge). Artifacts: `specs/001-quality-hardening/`, `.specify/memory/constitution.md`.
Done: T003–T013 (test infra + CI + runbook), T020–T022 (UX feedback standardization),
T023–T026 (tokens + i18n), T027–T028 (schema v1.0.1 bump + reconciliation).
Backlog: empty-state adoption, full i18n string migration, supabase-local
integration tests, telegram bot (`specs/002-telegram-bot`, deferred per plan).
**Owner-blocked:** T014–T016 (live apply — `docs/audits/LIVE_DB_RUNBOOK.md`),
T017 (role-matrix approval). **Commit (T029) withheld** until owner items clear,
per the single-commit-at-the-end instruction.
**Update 2026-12-16 (checkpoint):** role matrix approved and encoded (2.7 ✅,
schema.sql v1.1.0); checkpoint commit made (1.1 ✅). Remaining: live-DB
validation + apply (2.1–2.4 / T014–T016 — runbook §1 ready incl. the new §7
registration-policy question) and the backlog list above.

## Skills-audit sprint (specs/002-skills-hardening, 2026-12-16)

Audited via three published skills (modern-web-guidance × supabase-agent-skills ×
unslop) — report: `docs/audits/SKILLS_AUDIT.md`. Implemented (schema.sql **v1.2.0**):
🔴 users RLS privilege-escalation fix (own-row read / admin-only writes) ·
🔴 auth.ts no longer derives roles from user_metadata nor defaults to admin ·
🔴 EXECUTE revoked from anon/PUBLIC on all functions (12.2) · policies modernized
(`TO authenticated`, `(select auth.uid())`, explicit `WITH CHECK`) · 13 FK/join
indexes · IST date helper at former UTC "today" sites · toast `role="status"` ·
Netlify security headers (CSP pinned to the PWA inline-script hash) · unslop
polish (Login title, no pulse, no exclamations) · §13.6/runbook now tell the
truth about live-only `sync_user_role`/`upsert_attendance_record`.
Gates: A 0 · B 39/39 · C ✅ · SQL parse ✅. **Live apply (2.1–2.4) now carries
v1.0.0 → v1.2.0 in one shot.**

**Update 2026-12-17 (live apply):** owner applied schema.sql — v1.0.0→v1.3.0 all
stamped (`schema_version`), orphan policies swept, `sevadal_attendance_view`
recreated (it never existed live — report screens were failing), zones/kshetras
captured, telegram tables dropped. Remaining: 2.3 (`upsert_attendance_record`
DDL capture), 1c grants record, members/report screens confirmation.

**Update 2026-12-17 (specs/003):** unslop recommendations implemented —
vardi-blue accent tokens (#1D4ED8 family) + ID-card preview in the issue
flow. Specs: `specs/003-brand-accent-and-id-card/`. Gates: 0 TS · 45 tests ·
build OK.

**Update 2026-12-17 (T015 CLOSED):** upsert_attendance_record captured and
defined (schema.sql §10.11, v1.3.1) — zero live-only objects remain; members
SELECT verified live (orphan-policy fix proven); drift-test function parity
now full. Awaiting the owner's one final idempotent apply of v1.3.1.
