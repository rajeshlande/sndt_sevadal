# Design & UX Audit — Sevadal Attendance (Impeccable methodology)

**Date:** 2026-12-16 · **Method:** Impeccable `audit` + `critique` framework: deterministic slop/quality detector where possible, manual heuristics review of code and build output. Findings ranked **P0 (blocking) → P3 (polish)**.

## Detector runs

| Run | Result |
|---|---|
| `npx impeccable detect src/` (83 files, regex rules) | **0 findings** — clean on the regex ruleset (no default-slop patterns: no purple-gradient soup, no nested-card soup, no cramped-padding patterns detected) |
| Element rules (contrast, tiny-text, etc.) | **Not run** — require a rendered page; no Chrome/Edge in this environment. Run `npx impeccable detect http://localhost:5173` locally for full coverage. **Treat this audit as an undercount.** |
| `.vue` HTML-engine config | Suggested config added at `.impeccable/config.json`; re-run for element rules on SFCs |

## Findings

### P1 — Performance: oversized vendor chunks
Build output shows multi-hundred-KB vendor chunks: `exceljs` **945 KB**, `vuetify` **689 KB**, `pdf-vendor` (jspdf) **443 KB**, `vue3-qr-reader` **224 KB**, `html2canvas` **201 KB**. Route-level lazy loading is in place (all views use dynamic `import()`), but heavy libraries should load at *action* time (Export/Print/Scan), not when the route loads. **Fix:** dynamic-import `exceljs`, `jspdf`, `html2canvas` inside the export/print/ID-card handlers.

### P1 — Code quality: 135 TypeScript errors
Baseline typecheck reports 135 errors (92× TS2339 `never`-property, 35× TS2345, 7× TS2322, 1× TS2698) — classic Supabase untyped-client inference collapsing to `never`. Blocks meaningful `strict` use and hides real bugs. **Fix:** add generated `Database` types (`supabase gen types typescript`) or typed view interfaces at the service boundary.

### P2 — Accessibility: verified basics only
`index.html` has `lang="en"`, responsive `viewport`, dual `theme-color` (good). Not yet verified: form label association in the many input-heavy views (RegisterSevadal, CardIssueForm…), focus management in `QRScannerDialog`/dialogs, keyboard access to scanner controls, contrast of the custom `mobile.css` palette. Vuetify 4 provides solid primitives but custom CSS and dialog flows need a pass. **Fix:** staged a11y pass (see IMPROVEMENT_PLAN Tier 3); cover the attendance-marking and QR flows first (highest daily use).

### P2 — UX: error/empty/loading state consistency
`GlobalMessage.vue` exists (good pattern) but service code mixes `console.warn`/throws; dashboard has many async panels (`AnalyticsCard`, `AttendanceSummary`…) that need skeleton/empty states reviewed as a set (Impeccable `onboard` flow). **Fix:** inventory each view's empty/loading/error triple; standardize.

### P3 — Theme/design tokens
`theme-color` hints at `#f5f5f9` / `#25293c` pair (light/dark). Verify dark-mode coverage across all views and centralize tokens (Impeccable `extract`) before more UI is added.

### P3 — Copy clarity
Mixed-language domain terms (Satsang, Vardi, Sevadal Adhikari) are correct for the audience, but system messages (error strings in triggers like "Cannot issue new card…") should be user-tested for clarity (`clarify`).

## What is already good
- Consistent framework choice (Vuetify 4) instead of hand-rolled components; QR flows use dedicated libraries; PWA manifest + service worker present; router guards + lazy routes; the codebase showed zero default-slop patterns in the detector.


---

## Addendum (2026-12-16) — UX state standardization (spec 001, T020–T022)

### Inventory
- **Loading:** 18 views/components carry their own `loading` flags (patterns vary:
  `v-progress-circular`, skeleton loaders, disabled buttons).
- **Feedback:** `GlobalMessage.vue` + `stores/message.ts` is the standard; the
  audit found **12 native `alert()` calls** in 4 files (idCards/CardCollectForm,
  idCards/CardIssueForm, idCards/QRTestButton, RegisterSevadal).
- **Empty states:** 10 views embed ad-hoc "No ..." strings inline.

### Standard patterns (agreed in spec 001)
1. **Feedback** -> `useMessageStore().showMessage(text, 'success'|'error'|'warning'|'info')`.
   Native `alert()` is banned. **12/12 migrated; 0 remain.**
2. **Loading** -> per-view flags acceptable; prefer centered
   `v-progress-circular` with `aria-label`. (Backlog: shared AsyncState wrapper.)
3. **Empty** -> centered block: icon + title + one-line subtitle + optional action.
   Migration of the 10 ad-hoc strings is backlog.
