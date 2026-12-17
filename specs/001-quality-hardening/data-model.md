# Data Model: Quality & Hardening Program (001)

The database model IS `schema.sql` (single source of truth). This file lists only
the *program* entities introduced by this feature.

## Program Entities
- **SchemaVersion** — `version` (semver, PK), `applied_at`, `description`, `source`.
  One row per `schema.sql` release; created by US1/US3 changes.
- **RoleMatrix** — role (`admin` | `sevadal_adhikari` | `moderator`) × capability
  (read, create, update, delete on: events, sevadal_members, sevadal_attendance,
  id_cards, morning_satsang_duty, morning_satsang_attendance). Encoded as RLS
  policies in `schema.sql` §11.
- **QualityGate** — CI job (typecheck | build | test | security-scan) with pass/fail
  rules in `.github/workflows/ci.yml`.
- **LocaleBundle** — `src/locales/{en,mr,hi}.json`: namespace → key → string.

## Relationships
- RoleMatrix rules reference app roles stored in `public.users.role`.
- LocaleBundle keys referenced by views via `t('ns.key')`; missing-key fallback: en.

## Schema changes in this feature (all via `schema.sql`)
1. v1.0.0 already delivered: RLS corrections, anon revokes, security_invoker view.
2. v1.1.0 (US3): role-matrix policies on events / members / attendance / id_cards.
3. v1.2.0 (US1, owner-assisted): `upsert_attendance_record`, `sevadal_attendance_view`,
   `kshetra` captured DDL. (`telegram_users` removed as unused — owner
   decision 2026-12-16, schema.sql v1.1.1 §12.1.)
