# Spec 004 — UI/UX hardening (UI UX Pro Max audit)

Status: approved 2026-12-17 (owner: "plan it and implement it")
Process: github/spec-kit SDD · Source: `/home/user/audits/UI-UX-PRO-MAX-AUDIT.md`
Methodology rubric: UI UX Pro Max v2.0 (NextLevelBuilder) — 141 UX guidelines.

## Why

The UI/UX Pro Max audit scored the app strong on Performance/Style/Layout but
found 4 CRITICAL accessibility gaps (unlabeled icon buttons, faint focus ring,
no skip link, no unsaved-changes guards) plus HIGH/MEDIUM polish debt (nav
overload, unreachable dark theme, raw hexes, missing tabular figures, weak
form error flow, inconsistent empty states, blunt reduced-motion, static
`lang`). Owner approved the report's fix order.

## What changes

- **R1 · Accessibility (F-01…F-04):** every icon-only control gets an
  accessible name; focus ring ≥3:1; skip link + route-change focus; unsaved-
  changes guards on the four long forms.
- **R2 · Professional polish (F-05…F-08):** drawer grouped by purpose; dark
  theme exposed (toggle + contrast verified); zero raw hex in components;
  tabular figures in data displays.
- **R3 · Refinement (F-09…F-16):** failed-submit focus + error summary;
  consistent empty states; reduced-motion covers transitions; `validate-on`
  standardized; `html lang` follows locale; touch-action; table pagination;
  tooltip affordance check.

## Requirements & acceptance criteria

- **F-01** Zero `v-btn`-style `icon="mdi-*"` tags without `aria-label`
  (locked by test; 131 sites today).
- **F-02** Custom focus ring ≥3:1 against adjacent surface (no bare
  `outline:none` without a compliant substitute).
- **F-03** First-focusable "Skip to content" link; focus moves to `<main>`
  after route change.
- **F-04** `useUnsavedGuard` (beforeunload + onBeforeRouteLeave, only when
  dirty) on EditSevadalMember, BulkUpload, EventForm(s), CardIssueForm.
- **F-05** Drawer destinations grouped (subheaders); active item keeps a
  non-color-only indicator.
- **F-06** Theme toggle in the app bar, persisted; dark palette text ≥4.5:1
  (test-computed).
- **F-07** Zero hex literals in `.vue` files (test); all color via tokens.
- **F-08** `tabular-nums` on data tables/stat numbers.
- **F-09** Failed submit focuses first invalid field; multi-error forms get a
  `role="alert"` summary.
- **F-10** Actionable empty copy on the main data screens.
- **F-11** `prefers-reduced-motion` also neutralizes transitions/animations.
- **F-12** Forms validate on `blur lazy`; empties reported on submit.
- **F-13** `document.documentElement.lang` tracks the active locale.
- **F-14…F-16** Tooltips not sole affordance; `touch-action: manipulation` on
  controls; `items-per-page` sane on big tables.

## Success criteria

Guard tests green (aria-label census, focus contrast, hex sweep, dark
contrast, reduced-motion block) · 0 TS errors · all tests · build OK.

## Out of scope

Full manual WCAG certification (screen-reader run), i18n copy migration
(backlog 3.5), visual redesign of any screen.

## Progress (2026-12-16)

Implementation COMPLETE (T001-T014). Gates: **vue-tsc 0 errors · 54/54 tests
(incl. 9 new UI/UX guard tests) · production build OK.** One scoping
correction vs. the audit: the focus-ring opacity is **0.65**, not 0.35 —
0.35 blended against the app surface measures 1.76:1, under the 3:1 rule;
the guard test asserts the blended contrast, not a flat value. See
tasks.md "Implementation notes" for the full deviation log.
