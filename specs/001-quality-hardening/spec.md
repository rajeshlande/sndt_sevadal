# Feature Specification: Quality & Hardening Program (Improvement Plan Completion)

**Feature ID**: 001 · **Status**: In progress · **Created**: 2026-12-16
**Source**: `IMPROVEMENT_PLAN.md` (audit-driven tracker) — this spec transforms its
remaining work into the SDD workflow and carries it to completion.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Database Hardening Reaches Production (Priority: P1) 🎯

A Sevadal admin knows the member registry is protected: the corrected RLS policies
and grant revocations from the December audit are live, and the live database and
`schema.sql` describe the same system.

**Why this priority**: Two HIGH-severity findings (any-user attendance forgery,
anonymous PII exposure) are fixed in `schema.sql` but remain exploitable on the
live database until it is applied.

**Independent Test**: Query `pg_policies`/`role_table_grants` on the live DB; the
broken policy text is gone and `anon` holds no PII access. Fresh-database apply of
`schema.sql` succeeds twice (idempotent).

**Acceptance Scenarios**:
1. **WHEN** `schema.sql` is applied to the live database **THEN** the attendance
   INSERT policy contains the role allow-list without the dead `IS NOT NULL` check.
2. **WHEN** an unauthenticated client requests `id_cards` or member RPCs
   **THEN** access is denied (401/403/404 per PostgREST).
3. **WHEN** validation queries (NEEDS-VALIDATION §1–§6) are run **THEN** results are
   recorded and `schema.sql` is corrected where reconstruction diverges.
4. **WHEN** `upsert_attendance_record`, `sevadal_attendance_view`, `kshetra`
   DDL is captured **THEN** it is committed into `schema.sql` and the file
   version is bumped. (`telegram_users` removed as unused — owner decision
   2026-12-16.)

### User Story 2 - Automated Quality Gates (Priority: P1) 🎯

A contributor pushes a change and CI immediately tells them whether types, build,
tests, and security scans are clean; dependency automation cannot silently break
the pinned toolchain.

**Independent Test**: Open a test PR; CI runs and reports; a simulated
`typescript@7` bump is blocked by the dependency guardrail.

**Acceptance Scenarios**:
1. **WHEN** a commit/PR is pushed **THEN** CI runs `vue-tsc`, `npm run build`, and
   `npm test` and fails on any regression.
2. **WHEN** the design/security detector finds a P0/P1 issue **THEN** CI annotates
   the PR.
3. **WHEN** Dependabot proposes `typescript` ≥ 7 **THEN** the proposal is ignored
   until `vue-tsc` supports TS 7 (documented pin).

### User Story 3 - Role-Based Access Control (Priority: P2)

An admin, sevadal_adhikari, and moderator each can do exactly their job — no more,
no less — enforced by the database.

**Independent Test**: For each role, attempt each CRUD verb on events, members,
id_cards, attendance; observe the policy matrix.

**Acceptance Scenarios**:
1. **WHEN** a moderator attempts to delete an event **THEN** the database rejects it.
2. **WHEN** a sevadal_adhikari marks attendance **THEN** it succeeds.
3. **WHEN** any authenticated user attempts to edit members outside their role
   **THEN** the database rejects it per the approved matrix.

### User Story 4 - Test Infrastructure (Priority: P2)

Critical logic (QR payload handling, ID-card business rules, reporting
transformations) has unit tests that run locally and in CI.

**Acceptance Scenarios**:
1. **WHEN** `npm test` runs **THEN** the suite executes with vitest and passes.
2. **WHEN** a service's pure logic regresses **THEN** a test fails in CI.

### User Story 5 - Consistent UX States (Priority: P2)

Every view shows clear loading, empty, and error states using the shared
`GlobalMessage` pattern — no dead spinners or silent failures.

**Acceptance Scenarios**:
1. **WHEN** any list view loads **THEN** a loading indicator shows until data
   arrives; an empty set shows guidance; a failure shows an actionable message.

### User Story 6 - Design Tokens & Localization Foundation (Priority: P3)

Light/dark themes draw from central tokens; UI strings sit in locale files
(English, Marathi, Hindi) with a language switcher — full string migration
continues incrementally.

**Acceptance Scenarios**:
1. **WHEN** the OS theme flips **THEN** the app follows via token-driven themes.
2. **WHEN** a user selects मराठी **THEN** seeded navigation strings render in Marathi.

### Edge Cases
- Live DB diverges from reconstructed DDL (legacy tables) — schema.sql must converge
  without data loss (`CREATE TABLE IF NOT EXISTS` + additive `ADD COLUMN` only).
- A role row is missing from `users` (auth exists, profile doesn't) — policies deny
  writes but never crash the client.
- CI runs without Chrome — detector falls back to source rules; rendered-page scan
  is a scheduled/manual job.
- `vue-tsc 4` releases mid-program — TS 7 upgrade is its own bounded change.

## Requirements *(mandatory)*

### Functional Requirements
- **FR-001**: System MUST enforce all database access through RLS policies with
  least privilege; `anon` MUST NOT read PII.
- **FR-002**: `schema.sql` MUST remain idempotent, versioned, and complete
  (including `upsert_attendance_record`, `sevadal_attendance_view`, `kshetra`
  once captured; `telegram_users` removed as unused).
- **FR-003**: CI MUST gate every change on typecheck (0 errors), build, and tests.
- **FR-004**: Dependency automation MUST NOT bump `typescript` beyond `~6.0.3`
  until `vue-tsc` supports TS 7.
- **FR-005**: Role permissions MUST be defined by an owner-approved matrix and
  enforced in database policies.
- **FR-006**: Critical business logic MUST have unit tests runnable via `npm test`.
- **FR-007**: Views MUST render loading/empty/error states via shared patterns.
- **FR-008**: Theme colors MUST come from central tokens; UI strings MUST live in
  locale files for en/mr/hi.
- **FR-009**: Blocked items (live-DB access, upstream releases) MUST be tracked
  with owner-facing instructions, not silently deferred.

### Key Entities
- **Schema Version**: semver of `schema.sql`; one `schema_version` row per release.
- **Role Matrix**: role × capability mapping (admin, sevadal_adhikari, moderator).
- **Quality Gate**: CI job definition (typecheck/build/test/scan).
- **Locale Bundle**: namespace → string map per language.

## Success Criteria *(mandatory)*

### Measurable Outcomes
- **SC-001**: 0 TypeScript errors, green build, green tests on every CI run.
- **SC-002**: `schema.sql` covers 100% of database objects the app touches
  (0 undocumented live-only objects after US1 completes).
- **SC-003**: 0 HIGH/CRITICAL security findings open (both December HIGH findings
  verified fixed on the live DB).
- **SC-004**: Every CRUD verb on every privileged table is covered by exactly one
  role-matrix rule.
- **SC-005**: All P1/P2 views exhibit loading, empty, and error states.

## Assumptions
- Owner performs the live-DB apply (US1) via Supabase SQL editor using prepared
  artifacts; agent validates results pasted back.
- The role matrix draft (below) is the default unless the owner overrides it:
  `admin` = all; `sevadal_adhikari` = manage events/members/attendance/morning
  duty; `moderator` = mark attendance (event + morning), read everything.
- Telegram bot remains a separate future spec (002); it is out of scope here.
  The unused `telegram_users` table is removed (owner decision 2026-12-16);
  spec 002 must define its own storage if it proceeds.
