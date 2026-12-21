# Plan 004 — UI/UX hardening

Technical approach · brownfield (Vue 3 + TS + Vuetify 4)

## F-01 aria-labels (mechanical sweep)

- Inventory every `icon="mdi-*"` / `:icon=` tag (131) across `.vue` files.
- Label strategy: context label ("Edit member", "Scan QR code", "Delete
  card") — default map by icon (mdi-pencil→Edit, mdi-delete→Delete, mdi-eye→View,
  mdi-qrcode-scan→Scan QR code, …) with per-site overrides where the generic
  name misleads. Plain strings (matches surrounding copy; i18n migration is
  backlog 3.5).
- Test: every `icon="mdi-…"` tag slice (up to its closing `>`) contains
  `aria-label`.

## F-02 focus ring

- `sneat-theme.scss` focus block: `outline: none` → keep custom ring but at
  ≥3:1: `box-shadow: 0 0 0 3px rgba(var(--sneat-primary-rgb), 0.35)` +
  2px border. Sweep other `outline:none` sites.
- Test asserts no `rgba(var(--sneat-primary-rgb), 0.1)` focus ring remains.

## F-03 skip link + route focus

- `AppLayout.vue`: visually-hidden skip link (first in tab order) →
  `#main-content`; `<main id="main-content" tabindex="-1">`.
- `router.afterEach` → `document.getElementById('main-content')?.focus()`.

## F-04 unsaved guard

- `src/composables/useUnsavedGuard.ts`: `useUnsavedGuard(isDirty:
  Ref<boolean>)` registering `onBeforeRouteLeave` (confirm) + `beforeunload`.
- Wire with dirty tracking (deep-watch form vs snapshot) in:
  EditSevadalMember, BulkUpload, EventForm (components/events), CardIssueForm.

## F-05 nav grouping

- AppLayout drawer: subheaders — Attendance / Reports / ID Cards /
  Management. Routes unchanged. Active state = Vuetify `color="primary"` +
  `border` indicator (not color-only: `v-list-item` active adds density/
  border start).

## F-06 dark toggle

- `AppLayout.vue` app-bar icon button (theme toggle) calling
  `useTheme().global.name.value` swap light/dark; persist
  `localStorage['sevadal-theme']`; apply on boot in `App.vue`.
- Dark contrast computed in tests (`#a8b1bb` on `#2b2c40` ≈ 5.9:1 ✓;
  also check error/success in dark).

## F-07 hex sweep

- Replace 26 hex literals in `.vue` with `var(--color-*)` / theme roles
  (semantic mapping per site). Test: zero hex literals in `src/**/*.vue`.

## F-08 tabular figures

- `style.css`/`sneat-theme.scss`: `.v-data-table td, .v-data-table th,
  .stat-number { font-variant-numeric: tabular-nums; }`.

## F-09 failed-submit flow

- `src/composables/useFormErrors.ts` (or inline helper): after
  `validate()` fails → focus first invalid input by error id; build
  `role="alert"` summary list for forms with >1 field (CardIssueForm,
  EditSevadalMember, EventForm). Keep inline field errors (already good).

## F-10…F-16 small passes

- Empty copy: `no-data-text`/dedicated slots on SevadalMembers,
  EventAttendanceReport, AttendanceReport, IDCardOperations tables.
- Reduced-motion: extend `mobile.css` block with
  `transition-duration/animation-duration: .01ms !important`.
- `validate-on="blur lazy"` on the main v-forms.
- `watch(locale)` in `App.vue` → `document.documentElement.lang`.
- `button, a { touch-action: manipulation }` in base CSS.
- `:items-per-page="25"` on SevadalMembers + report tables.
- Tooltips: ensure each `v-tooltip` trigger has `aria-label` (covered by F-01
  sweep) or accompanying text.

## Testing

`tests/ui-ux-guards.test.ts`: aria-label census · focus ring not 0.1-alpha ·
zero hex in .vue · dark pair ≥4.5:1 (computed) · reduced-motion block covers
transition/animation · skip-link present · tabular-nums present.
Existing suites stay green (45 → ~52).
