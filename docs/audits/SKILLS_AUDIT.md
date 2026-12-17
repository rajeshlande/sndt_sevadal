# Skills Audit — modern-web-guidance × supabase-agent-skills × unslop

**Date:** 2026-12-16 · **Scope:** Sevadal Attendance (Vue 3 + Vuetify PWA, Supabase/PG17, Netlify)
**Method:** guidance applied manually from the three published skills (no skill bundles installed, per owner preference).

| Skill | Source | How it was used |
|---|---|---|
| modern-web-guidance (GoogleChrome) | `npx modern-web-guidance` (v0.0.196, run under Node 22 wrapper) | Skill's broad-audit fallback: `list` catalog (192 use cases) + `retrieve` of 15 guides matching this app (js/dates, forms, security, accessibility, performance, dialogs, toasts, tables). `legacy-scan` is not published in the npm CLI yet — noted, fallback used as the skill documents. |
| supabase-agent-skills (supabase) | `skills/supabase` + `skills/supabase-postgres-best-practices` | Security checklist + Postgres rule categories applied to `schema.sql`, RLS policies, and `src/lib/supabase.ts` usage. |
| unslop (heydamir, CC-BY-4.0) | `skills/unslop` + `references/signs.md` | Sign-by-sign UI/copy audit (code + templates; no screenshot tool in this environment). Verdict: **light slop → polish mode**. |

---

## P0 — Critical security (Supabase skill)

### SB-A · `users` table policy allows privilege self-elevation 🔴
`users_authenticated_all` is `FOR ALL USING (auth.role()='authenticated')` — **any signed-in
user can INSERT/UPDATE their own `users` row including `role='admin'`**. Since the approved
role matrix made `users.role` the root of trust (`is_admin()` etc.), this is a full privilege
escalation to admin. *(Baseline gap §13.7; the role matrix makes it critical.)*
**Fix:** own-row `SELECT`; INSERT/UPDATE/DELETE restricted to `is_admin()`.

### SB-B · Client auth fallback grants admin from user-editable metadata 🔴
`src/stores/auth.ts` fallback (when the `users` row is missing) reads
`user_metadata.role` and **defaults to `'admin'`**. Supabase skill: *never use
`user_metadata` claims in authorization — users can edit their own*. DB RLS currently
blocks the worst outcome (no `users` row → all role helpers false), but the client
shows admin UI and the pattern is one refactor away from real elevation.
**Fix:** drop metadata-derived roles; no-elevation fallback (profile stays null → member-level UI).

## P0 — Critical security (Supabase skill, continued)

### SB-C · 23 `SECURITY DEFINER` functions with default PUBLIC EXECUTE 🔴
Postgres grants `EXECUTE` to `PUBLIC` on every new function; schema.sql has **23
SECURITY DEFINER functions and zero REVOKEs** → `anon` can call RPCs such as
`list_attendance_records`, `mark_morning_attendance`, `is_admin()`. Supabase skill:
*SECURITY DEFINER functions in `public` are a public API unless EXECUTE is revoked*.
**Fix:** `REVOKE EXECUTE ... FROM anon, PUBLIC` + explicit `GRANT ... TO authenticated`
+ `ALTER DEFAULT PRIVILEGES` guard for future functions.

## P1 — High

### SB-D · Deprecated `auth.role()` + bare `auth.uid()` in policies 🟠
11 policies use `auth.role()` (deprecated per Supabase skill; breaks silently with
anonymous sign-ins) and 9 use bare `auth.uid()` (no `(select …)` plan-stability
wrapper). UPDATE policies on profile/settings/notifications omit explicit `WITH CHECK`.
**Fix:** `TO authenticated` clauses, `(select auth.uid())`, explicit `WITH CHECK`.

### SB-E · Missing indexes on FK/join columns 🟠
`query-missing-indexes` (CRITICAL rule): only the morning-satsang tables are indexed.
Unindexed: `sevadal_attendance(event_id, member_id, marked_by, updated_by)`,
`id_cards(member_id, issued_by, collected_by, updated_by)`,
`id_card_transactions(card_id, member_id, performed_by)`, `notifications(user_id)`,
`user_settings(user_id)`, `users(unit_id)`. Attendance joins drive every report RPC.
**Fix:** b-tree indexes on all FK columns.

### MW-1 · "Today" is computed in UTC — off-by-one for IST users 🟠
`new Date().toISOString().split('T')[0]` is used for today's date (id-card issue/collect,
report defaults). For IST users the result is *yesterday's* date between 00:00–05:30
IST (the known bug.md timezone class). modern-web-guidance `capture-location-agnostic-data`
/ `sort-high-precision-timestamps`.
**Fix:** `localTodayISO()` helper in `src/utils/dateUtils.ts` (local calendar date).

### MW-2 · Toast feedback is silent to screen readers 🟠
`GlobalMessage.vue` snackbar has no `aria-live`/`role="status"` — and 12 blocking
`alert()` calls were just migrated to it (alerts were announced; toasts are not).
modern-web-guidance `persistent-toast-notifications` + `accessibility`.
**Fix:** `role="status"` + `aria-live="polite"` on the snackbar content.

## P2 — Medium/Low

- **MW-3** No security headers on Netlify (no CSP/X-Content-Type-Options/Referrer-Policy/
  frame-ancestors/Permissions-Policy). `netlify.toml` has build + SPA redirect only →
  add a conservative `[[headers]]` block (CSP compatible with Vuetify inline styles +
  `*.supabase.co` connect-src). *(security guide Phase 1 quick wins)*
- **SB-F** Documentation drift: `sync_user_role()` is live-only but §13.6 lists only
  `upsert_attendance_record`, and the runbook §3 wrongly claims schema.sql replaces
  `sync_user_role`. Also `handle_new_user` creates only a `profiles` row — the
  `users`-row creation path needs live validation (T015).
- **MW-4** Verified clean: no `v-html`/user-HTML sinks (only `innerHTML=''` clearing in
  qrScanner.ts) → `sanitize-untrusted-html` not applicable; QR JSON fields render via
  text bindings only.
- **MW-5** Verified acceptable: Vuetify rule-based validation (validate-after-interaction
  semantics), 15 `autocomplete` attributes present, IME enter-submit is composition-
  guarded by modern browsers (note only).

## UnSlop (verdict: light slop → polish mode)

Brand is the established Sneat/Vuetify template — palette, type and layout stay
(polish mode per the skill). Signs found and fixed:

| # | Sign | Where | Fix |
|---|---|---|---|
| U-1 | Greeting headline "Welcome Back" | Login.vue | product sign-in title |
| U-2 | `animation: pulse` on non-live stat | AnalyticsCard.vue | static |
| U-3 | Exclamation copy ("Registration successful!") | RegisterSevadal + one more | plain statements |
| U-4 | Gradient helper classes unused in views; card gradients | sneat-theme.scss, AnalyticsCard, Home | dead helpers removed; card gradients are brand (kept, noted) |
| U-5 | Emoji in UI | — | **none found** (only code comments + README headings) |

---

## Improvement plan → Spec-Kit `specs/002-skills-hardening/`

1. **US1 (P0) Close privilege escalation:** SB-A users policies + SB-B auth fallback.
2. **US2 (P0) Function EXECUTE lockdown:** SB-C.
3. **US3 (P1) Policy modernization + indexes:** SB-D + SB-E.
4. **US4 (P1) Correctness & a11y:** MW-1 date helper + MW-2 toast announcement.
5. **US5 (P2) Headers + docs drift + polish:** MW-3 headers, SB-F docs, U-1..U-3 copy/pulse.

All findings are agent-implementable now except live-DB apply (owner step, runbook).
