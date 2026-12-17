# Spec 002: Skills Hardening (modern-web-guidance × supabase × unslop)

**Status:** implemented 2026-12-16 · **Input:** `docs/audits/SKILLS_AUDIT.md` · **Constitution:** `.specify/memory/constitution.md`

## Problem
The skills audit found two critical privilege-escalation paths (users table policy,
client auth fallback), a public-EXECUTE surface on 23 SECURITY DEFINER functions,
deprecated policy patterns, missing FK indexes, a UTC "today" off-by-one, and
silent toasts — plus light slop (greeting headline, pulse animation, exclamations).

## User Stories

### US1 · Privilege escalation closed (P0) 🎯
**AS** the system owner **I WANT** no self-elevation path to admin **SO THAT** the
role matrix is trustworthy.
- FR-001 `users` RLS: own-row SELECT; writes only `is_admin()`.
- FR-002 `auth.ts` never derives roles from `user_metadata` and never defaults to admin.
- SC: Gates A/B green; drift test guards the users policy.

### US2 · Function EXECUTE surface locked (P0) 🎯
- FR-003 EXECUTE revoked from `anon`/`PUBLIC` on all functions; explicit grant to
  `authenticated`; `ALTER DEFAULT PRIVILEGES` guard for future functions.

### US3 · Policy modernization + query indexes (P1)
- FR-004 No `auth.role()` in policies (`TO authenticated`); `auth.uid()` wrapped in
  `(select …)`; UPDATE policies carry explicit `WITH CHECK`.
- FR-005 b-tree indexes on every FK/join column (attendance, id_cards,
  id_card_transactions, notifications, user_settings, users).

### US4 · Correctness & accessibility (P1)
- FR-006 "Today" uses a local-calendar helper (IST-safe), not UTC ISO slicing.
- FR-007 GlobalMessage announces via `role="status"` + `aria-live="polite"`.

### US5 · Security headers, docs truth, polish (P2)
- FR-008 Netlify security headers (CSP compatible with Vuetify + Supabase).
- FR-009 schema.sql §13.6 + runbook reflect `sync_user_role` live-only reality.
- FR-010 UnSlop polish: Login title, no pulse on non-live stat, no exclamation copy.

## Out of scope
Live-DB apply (owner, runbook) · telegram bot (spec 003) · full a11y remediation ·
visual redesign (brand kept per unslop polish mode).
