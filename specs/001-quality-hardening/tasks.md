# Tasks: Quality & Hardening Program (001)

## Format: `[ID] [P?] [Story] Description`
Status: `[ ]` pending · `[x]` done · `[~]` blocked (reason noted)

## Phase 1: Setup (Shared Infrastructure)
- [x] T001 Create spec artifacts (spec/plan/research/data-model/tasks) and ratify constitution
- [x] T002 Verify Gates A/B locally (vue-tsc 0 errors, build green) before starting

## Phase 2: Foundational (Blocking Prerequisites)
- [x] T003 [P] [US2] Add vitest dev dependency + `npm test` script + vitest.config
- [x] T004 [P] [US2] Create `.github/workflows/ci.yml` (typecheck + build + test + impeccable source scan)

## Phase 3: User Story 2 - Automated Quality Gates (P1) 🎯
### Implementation
- [x] T005 [US2] Create `.github/dependabot.yml` with `typescript` major-bump ignore + weekly npm checks
- [x] T006 [US2] Add CI job annotations for detector findings (`impeccable detect --github src/`)
- [x] T007 [US2] Document gates in README (badge-level summary) and tracker

## Phase 4: User Story 4 - Test Infrastructure (P2)
### Implementation
- [x] T008 [US4] Unit tests: `database.ts` ⇄ `schema.sql` drift check (table/function/view name parity)
- [x] T009 [US4] Unit tests: QR payload/scan logic (`qrService` pure parts)
- [x] T010 [US4] Unit tests: ID-card business-rule helpers (status transitions)
- [x] T011 [US4] Wire `npm test` into CI (done in T004) + verify green locally

## Phase 5: User Story 1 - Database Hardening Reaches Production (P1) 🎯
### Implementation (agent-side)
- [x] T012 [US1] Prepare one-shot "apply to live DB" runbook artifact (`docs/audits/LIVE_DB_RUNBOOK.md`)
- [x] T013 [US1] Add `sevadal_attendance_view` + `upsert_attendance_record` placeholders documented in schema.sql (done in v1.0.0 §13) — keep pending capture
### Implementation (owner-assisted) — blocked on live-DB access
- [~] T014 [US1] Owner: run NEEDS-VALIDATION §1–§6 queries; paste results back
- [~] T015 [US1] Agent: correct schema.sql from results; capture missing DDL; bump to v1.3.0
- [~] T016 [US1] Owner: apply schema.sql to live DB; agent verifies policies/grants

## Phase 6: User Story 3 - Role-Based Access Control (P2)
### Implementation — blocked on owner approval of matrix (R8)
- [x] T017 [US3] Owner: approve/adjust role matrix — APPROVED as drafted 2026-12-16
- [x] T018 [US3] Encode matrix in `schema.sql` §11 policies (events, members, attendance, id_cards); bump schema version to v1.1.0 — helpers is_admin/is_sevadal_adhikari/is_moderator/can_manage_core/can_mark_attendance; policies rewritten
- [x] T019 [US3] Update `src/types/database.ts` if any schema surface changes; keep Gates A/B green — 5 new functions typed; Gates A/B verified

## Phase 7: User Story 5 - Consistent UX States (P2)
### Implementation
- [x] T020 [US5] Inventory loading/empty/error handling across list views (Dashboard, Events, Members, Attendance, ID cards)
- [x] T021 [US5] Standardize feedback on GlobalMessage (12 `alert()` calls migrated across 4 files; 0 remain) + document loading/empty patterns
- [x] T022 [US5] Verify Gates A/B after UI edits

## Phase 8: User Story 6 - Tokens & i18n Foundation (P3)
### Implementation
- [x] T023 [US6] Create `src/styles/tokens.css` + wire Vuetify theme to tokens (light/dark)
- [x] T024 [US6] Add vue-i18n with `src/locales/{en,mr,hi}.json`; seed navigation + common actions
- [x] T025 [US6] Add language switcher (settings/app bar) persisting to user_settings/localStorage
- [x] T026 [US6] Track incremental string migration in tracker

## Phase 9: Convergence
- [x] T027 Run /speckit-analyze-style consistency check (artifacts ⇄ tracker ⇄ code)
- [x] T028 Update IMPROVEMENT_PLAN.md statuses; final Gates A/B/C run
- [x] T029 Final single commit of all work — checkpoint commit made 2026-12-16 (owner approved checkpointing; live-DB apply will be a follow-up commit)

## Deferred (separate bounded changes)
- [ ] Empty-state adoption across the 10 views with ad-hoc "No …" strings (pattern in DESIGN_AUDIT.md addendum)
- [ ] US7/3.6 Telegram bot → future `specs/003-telegram-bot/` (unused `telegram_users` dropped 2026-12-16; that spec defines its own storage)
- [ ] 3.7 TypeScript 7 upgrade → triggers on `vue-tsc` 4 release
- [ ] 3.1 full a11y remediation → needs rendered-page tooling; foundation kept warm
