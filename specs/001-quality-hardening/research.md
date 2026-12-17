# Research: Quality & Hardening Program (001)

Decisions carried from the 2026-12-16 audit session and re-verified for this plan.

## R1: TypeScript 7 is not viable yet (blocks any TS7 work)
- TS 7 = Go-native port; package exports only `lib/version.cjs` + `unstable/*`;
  no `typescript/lib/tsc`, which `vue-tsc 3.x` `require.resolve`s.
- Even TS 7.1 beta/rc keep `./lib/tsc` removed. `@typescript/typescript6` shim
  runs TS 6 under the hood — pointless indirection.
- **Decision**: pin `typescript ~6.0.3` (newest fully working with `vue-tsc 3.4.1`);
  Dependabot ignore rule for `typescript` major bumps. Revisit at `vue-tsc` 4.

## R2: Hand-written `Database` types are viable and high-leverage
- 135 baseline TS errors were Supabase `never`-type collapse from the untyped
  client. Hand-written `src/types/database.ts` (from `schema.sql`) drove them to 0.
- Critical gotchas: (a) named `interface`s don't satisfy `Record<string, unknown>`
  index-signature constraints — use `type` aliases; (b) supabase-js's
  `GenericTable` REQUIRES a `Relationships` array or the schema resolves to
  `never`; (c) `Update` should allow `null` for nullable columns.
- **Decision**: types mirror `schema.sql`; optimistic nullability documented in the
  file header; strictness pass tracked as follow-up.

## R3: Schema consolidation correctness over literal fidelity
- The migration history contained regressions (function rebuilt on a nonexistent
  `units` layout), a syntactically broken file (undated `get_event_attendance_data.sql`
  with a stray `DECLARE` block), and a dead role check (`role IS NOT NULL OR ...`).
- **Decision**: `schema.sql` pins the *working* definitions and records every
  correction in §13; broken/regressive variants excluded with rationale.

## R4: `sevadal_attendance_view` and `upsert_attendance_record` are live-only
- The app calls both; no migration defines them. Evidence: call sites in
  `src/services/reportingService.ts`, `src/stores/attendance.ts`.
- Embed `sevadal_members!member_id (id, gender)` works live ⇒ `sevadal_attendance`
  has a real FK on `member_id` (reconstructed schema now declares it).
- **Decision**: typed from usage in `database.ts`; DDL capture is task T004
  (owner-assisted); placeholders documented in `schema.sql` §13.5/§10.11.

## R5: CI without a browser
- Impeccable's element rules need Chrome (absent in sandbox/CI default runners).
- **Decision**: CI runs the source-rule detector (`impeccable detect src/`); the
  rendered-page scan is a documented manual/scheduled step.

## R6: Test scope for a greenfield suite
- No tests exist; highest ROI = pure logic: QR payload handling (`qrService`),
  ID-card business-rule helpers, report transform functions, stores' computed
  logic, `schema.sql` drift check (database.ts ⇄ schema.sql names).
- **Decision**: vitest, node environment, no Supabase network calls — mock or
  extract pure functions.

## R7: i18n approach
- Audience is multilingual (Marathi/Hindi/English) but UI strings are inline today.
- **Decision**: vue-i18n with `src/locales/{en,mr,hi}.json`; seed navigation +
  common actions first; string migration is incremental (tracked in tracker).

## R8: Role matrix default (pending owner approval)
- Based on existing DB enforcement (morning satsang helpers) and app roles:
  `admin` = full CRUD everywhere; `sevadal_adhikari` = manage events, members,
  attendance, ID cards, morning duty; `moderator` = mark attendance (events +
  morning), read everything; all roles read everything.
