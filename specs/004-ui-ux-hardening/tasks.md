# Tasks 004 — UI/UX hardening

Format: [ID] [P?] [Story] · ✅ = done

- [x] T001 [P1] [F-01] Inventory + label all icon-only buttons (aria-label sweep) + census test
- [x] T002 [P1] [F-02] Focus-ring ≥3:1 (sneat-theme + outline:none sweep) + test
- [x] T003 [P1] [F-03] Skip link + focus-to-main on route change
- [x] T004 [P1] [F-04] useUnsavedGuard composable + wire EditSevadalMember/BulkUpload/EventForm/CardIssueForm
- [x] T005 [P2] [F-05] Drawer grouping (subheaders) + active-state check
- [x] T006 [P2] [F-06] Dark-theme toggle (app bar, persisted) + dark contrast test
- [x] T007 [P2] [F-07] Hex→token sweep (26 sites) + zero-hex test
- [x] T008 [P2] [F-08] Tabular figures on data tables/stats
- [x] T009 [P2] [F-09] Failed-submit: focus first invalid + role=alert summary on big forms
- [x] T010 [P3] [F-10] Actionable empty states on data screens
- [x] T011 [P3] [F-11] Reduced-motion covers transitions/animations
- [x] T012 [P3] [F-12] validate-on="blur lazy" standardization
- [x] T013 [P3] [F-13..F-16] html lang sync · touch-action · items-per-page · tooltip affordance check
- [x] T014 [P3] Gates (0 TS · tests · build) + docs + commit

## Implementation notes (2026-12-16)

- **F-02 ring alpha = 0.65, not 0.35.** WCAG math: a 0.35-alpha blend of
  `--color-primary` over the app surface lands at 1.76:1 — under the 3:1 rule
  the quick-reference demands. 0.65 blends to ~3.1:1. The guard test computes
  the blend and asserts ≥ 3:1, so the value is enforced, not asserted flatly.
- F-01 sweep found 20 label sites: 14 bare-icon `v-btn` (incl. 4 previously
  without tooltips), 6 gender-prop `v-icon` (role="img"), 2 status-mark icons.
  The "131 icon buttons" audit count included `prepend-icon` decorative glyphs
  beside visible text — those are not icon-only buttons and stay unlabeled.
- F-07 token additions: `--color-scan-surface` (QR quiet zones MUST stay
  white), `--color-camera-bg`, `--color-surface-muted`, `--color-border`,
  scrollbar tokens. Zero 6-digit hex remain in `src/**/*.vue` (guard-tested).
- F-09/F-13: all `v-data-table` now carry `no-data-text` (3 lacked any);
  `items-per-page` was already present on 6 sites, added to 3.
- F-05 groups: Overview / Attendance / Reports / Morning Satsang /
  Members & Cards / Account — order preserved (the pushed admin items make
  strict alphabetical grouping non-contiguous), subheaders render on change.
- New guard suite `tests/ui-ux-guards.test.ts` = 9 tests (census, ring
  contrast math, skip-link, zero-hex, dark-pair, tabular-nums, no-data-text,
  reduced-motion). Total suite 54/54.
