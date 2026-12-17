# Tasks 002: Skills Hardening

Status: `[ ]` pending · `[x]` done

## Phase 1 — P0 security
- [x] T001 [US1] schema.sql v1.2.0: replace `users_authenticated_all` with own-row SELECT + admin-only manage policies
- [x] T002 [US1] auth.ts: remove user_metadata role derivation + admin default (profile null fallback)
- [x] T003 [US2] schema.sql: REVOKE EXECUTE from anon/PUBLIC on all functions + GRANT to authenticated + ALTER DEFAULT PRIVILEGES guard

## Phase 2 — P1 modernization
- [x] T004 [US3] schema.sql: `auth.role()` → `TO authenticated`; `(select auth.uid())`; explicit WITH CHECK
- [x] T005 [US3] schema.sql: FK/join indexes (attendance, id_cards, id_card_transactions, notifications, user_settings, users)
- [x] T006 [US4] src/utils/dateUtils.ts `localTodayISO()` + replace UTC "today" sites
- [x] T007 [US4] GlobalMessage: role="status" + aria-live="polite"

## Phase 3 — P2 headers, docs, polish
- [x] T008 [US5] netlify.toml security headers (CSP + friends)
- [x] T009 [US5] schema.sql §13.6 + LIVE_DB_RUNBOOK sync_user_role truth (also runbook §3)
- [x] T010 [US5] UnSlop polish: Login title, AnalyticsCard pulse, exclamation copy

## Phase 4 — Verify & converge
- [x] T011 [US1-5] Extend schema-drift tests with policy regression guards
- [x] T012 Gates A/B/C/D + schema parse; tracker update; commit

## Deferred
- [ ] Live apply + verify (owner, runbook §3–4 — includes these fixes)
- [ ] Visual redesign moment (unslop "one bright element") — only if owner asks
