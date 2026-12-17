# Sevadal Attendance Constitution

## Core Principles

### 1. Schema is Law: `schema.sql` is the Single Source of Truth
Every database object (tables, functions, triggers, views, RLS, grants) lives in
`schema.sql`. The file MUST be idempotent and versioned (`schema_version` table +
header changelog). No ad-hoc SQL in dashboards or orphaned migration files. Changes:
edit the file, bump semver, add a `schema_version` row, apply.

### 2. Security First: Least Privilege by Default
Every table has RLS enabled; grants go to `authenticated` only unless a written
exception exists. No PII for `anon`. No secrets or environment values in git
(`.env.example` only). Role checks live in the database (policies/SECURITY DEFINER
RPCs), not only in the UI. Findings require a crossed trust boundary; missing best
practices are hardening, tracked separately.

### 3. Typed, Green, and Building
`vue-tsc --noEmit` MUST report 0 errors; `npm run build` MUST pass; unit tests
MUST pass. The Supabase client is typed from `src/types/database.ts`, which mirrors
`schema.sql`. Toolchain pins (e.g. `typescript ~6.0.3`) exist for documented
compatibility reasons and change only with evidence.

### 4. Performance and Simplicity
Heavy libraries (exceljs, jspdf, html2canvas) load at action time via dynamic
imports, never at route load. Prefer Vuetify primitives and existing services over
new abstractions. Route-level lazy loading stays mandatory.

### 5. Change Discipline: Reviewable Bounded Slices
Work proceeds as bounded specs (spec → plan → tasks → implement → converge).
Compatibility boundaries are stated up front. Blocked items are marked, not
silently skipped. This tracker (`IMPROVEMENT_PLAN.md`) and spec artifacts are kept
in sync with reality.

## Quality Gates
- Gate A (every change): `npx vue-tsc --noEmit` = 0 errors, `npm run build` passes.
- Gate B (every change): affected unit tests pass (`npm test`).
- Gate C (before release): security regression scan (`impeccable detect`) clean at
  P0/P1; schema.sql version bumped for any DB change.
- Gate D (before commit of secrets-related work): no tracked `.env`, no credentials
  in git (`git ls-files` check).

## Governance
This constitution governs all planning and implementation in this repository.
Amendments require a version bump and a note in the changelog below.

**Version**: 1.0.0 | **Ratified**: 2026-12-16 | **Last Amended**: 2026-12-16

### Changelog
- 1.0.0 — Initial constitution, grounded in the 2026-12-16 audit + schema
  consolidation (see `IMPROVEMENT_PLAN.md`, `schema.sql` §13).
