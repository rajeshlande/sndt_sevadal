# Implementation Plan: Quality & Hardening Program (001)

## Summary
Completes the audit-driven `IMPROVEMENT_PLAN.md` remaining work via SDD: apply and
converge database hardening (US1), install automated quality gates (US2), enforce a
role matrix in Postgres (US3), add vitest coverage for critical logic (US4),
standardize UX states (US5), and establish tokens + i18n foundations (US6).

## Technical Context
- **Stack**: Vue 3.5 + Vite 8.4 + TypeScript 6.0 (pinned `~6.0.3`) + Vuetify 4 +
  Pinia 4 + vue-router 5; Supabase (PostgREST + auth + RLS), PG 17.
- **Toolchain constraint**: `vue-tsc 3.4.1` cannot run TS 7 (native port dropped
  `typescript/lib/tsc`) — pin holds until `vue-tsc` 4.
- **Testing (new)**: vitest (node env for services/utils; happy-dom where DOM
  needed). No test infra existed before this feature.
- **CI (new)**: GitHub Actions — typecheck/build/test + `impeccable detect` source
  scan + Dependabot guardrails.
- **DB**: `schema.sql` v1.0.0 (idempotent, `schema_version` table). All DB changes
  bump its version per constitution.
- **Constraints**: no live-DB credentials in the workspace; US1 executes through the
  owner's Supabase SQL editor with prepared artifacts.

## Constitution Check
- [x] Schema-only DB changes (schema.sql + version bump) — US1/US3 comply.
- [x] Least privilege / no anon PII — US1/US3 are exactly this.
- [x] Gate A/B enforced by CI — US2.
- [x] Action-time heavy imports already landed (2.6); maintained by tests/gates.
- [x] Bounded slice with marked blockers — this spec.

## Project Structure

### Documentation (this feature)
```
specs/001-quality-hardening/
  spec.md        # requirements, stories (this feature)
  plan.md        # this file
  research.md    # decisions + evidence
  tasks.md       # T001.. execution checklist
  data-model.md  # entities (thin; schema.sql is the model)
```

### Source Code (repository root)
```
schema.sql                    # DB source of truth (US1/US3 changes)
src/types/database.ts         # typed mirror of schema.sql (kept in sync)
tests/                        # NEW: vitest suites (US4)
.github/workflows/ci.yml      # NEW: gates (US2)
.github/dependabot.yml        # NEW: guardrails (US2)
src/locales/{en,mr,hi}.json   # NEW: i18n foundation (US6)
src/styles/tokens.css         # NEW: design tokens (US6)
IMPROVEMENT_PLAN.md           # cross-tracker (kept in sync)
```

## Complexity Tracking
| Complexity | Driver | Mitigation |
|---|---|---|
| Live-DB divergence (US1) | legacy tables reconstructed from usage | NEEDS-VALIDATION queries first; additive-only schema.sql edits |
| Role matrix (US3) | behavior change to policies | owner approval gate; conservative default matrix in spec |
| i18n breadth (US6) | many strings across views | foundation + seeded strings now; incremental migration tracked |
