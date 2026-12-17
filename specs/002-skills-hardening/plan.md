# Plan 002: Skills Hardening

## Approach
All changes agent-side in `schema.sql` (bump v1.2.0) + `src/` + `netlify.toml` + docs.
Schema changes are idempotent and ride the pending live apply (runbook).

## Technical decisions
- **users RLS** (SB-A): replace `users_authenticated_all` with `users_select_own_or_admin`
  (own row or `is_admin()`) + `users_manage_admin` (FOR ALL, `is_admin()`). Trigger-side
  row creation is unaffected (SECURITY DEFINER).
- **Auth fallback** (SB-B): when the `users` row is missing → `profile = null`
  (member-level UI). Display name may still fall back to metadata (identity ≠ authorization).
- **EXECUTE lockdown** (SB-C): `REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM
  anon, PUBLIC;` then `GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;`
  plus `ALTER DEFAULT PRIVILEGES IN SCHEMA PUBLIC REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC`.
  Trigger firing does not require the invoking user to hold EXECUTE — safe.
- **Policy syntax** (SB-D): `TO authenticated` replaces `auth.role()='authenticated'`
  checks; `(select auth.uid())` wrapper; explicit `WITH CHECK` on the three UPDATE
  policies. Role-matrix helpers unchanged.
- **Indexes** (SB-E): `idx_*` b-trees on all FK columns listed in the audit.
- **Dates** (MW-1): `localTodayISO()` in `src/utils/dateUtils.ts` (local getFullYear/
  Month/Date). Applied at id-card issue/collect + report default range.
- **Headers** (MW-3): conservative CSP — `default-src 'self'`, `script-src 'self'`,
  `style-src 'self' 'unsafe-inline'` (Vuetify), `img-src 'self' data: blob:`,
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co`,
  `frame-ancestors 'none'`, plus X-Content-Type-Options, Referrer-Policy,
  Permissions-Policy. No report-only phase available (no live header telemetry) —
  values chosen to be non-breaking for the SPA.
- **Regression guards:** extend `tests/schema-drift.test.ts` with policy assertions
  (no `auth.role()`, no `users_authenticated_all`, EXECUTE revokes present).

## Risks
- EXECUTE revoke could break an RPC the app calls as `anon` → none exist (app is
  behind auth; public registration inserts the table directly).
- CSP could block a needed source → Supabase + self + data/blob covered; Vuetify
  inline styles allowed.
