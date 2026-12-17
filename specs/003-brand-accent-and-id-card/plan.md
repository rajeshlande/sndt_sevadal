# Plan 003 — Brand accent + ID-card moment

Technical approach · brownfield (Vue 3 + TS + Vuetify 4 + Pinia)

## R1 — Token swap (single source of truth: spec 001 T023)

| Surface | Change |
|---|---|
| `src/styles/tokens.ts` | `lightColors.primary` + `darkColors.primary` → `#1D4ED8` |
| `src/styles/tokens.css` | `--color-primary` (light + any dark block) → `#1D4ED8` |
| `src/styles/sneat-theme.scss` | `--sneat-primary: #1D4ED8` · `-light: #4B74E8` · `-dark: #1A3FB0` · `-rgb: 29, 78, 216` |
| sweep | grep `#696cff|#8084ff|#5f61e6|105, 108, 255` in `src/ index.html public/` → 0 (incl. `manifest`/`theme-color` if present) |

Vuetify derives hover/active variants from `primary`; `on-primary` stays
`#ffffff` (contrast 6.66:1 on `#1D4ED8`, WCAG AA ✓).

## R2 — `IDCardPreview.vue` (the one bright element)

Anatomy (from the approved Direction — "the register and the badge"):
- Card: max-width 340px, `aspect-ratio: 1.586`, radius 12px, 1px hairline
  `rgba(16,24,40,.08)`, layered shadow `0 1px 2px rgba(16,24,40,.06),
  0 12px 24px -8px rgba(16,24,40,.12)` — weight without gloss.
- Band: solid `var(--color-primary)`, white 12px text, product wordmark
  ("SNDT Sevadal") + "Sevadal ID" — plain text, no logo-as-gradient-tile.
- Body: initials monogram (hairline square), name 15–16px/500, meta 12px
  secondary, card number 12px mono (`ui-monospace` stack).
- QR: `qrcode.vue` (dep exists, v3) — 84px, level M, black on white, quiet.
- No glows, no gradients, no emoji — one rich object on a quiet page.

Integration: `CardIssueForm.vue` — `<IDCardPreview v-if="selectedMember"
:member="selectedMember" :qr-value="formData.qr_code || selectedMember.qr_code
|| selectedMember.id" />` above the form fields. Component is standalone
(reusable later on profiles/print — not in scope now).

## Testing

- `tests/id-card-preview.test.ts` — mount with a member fixture; assert name,
  meta, initials, card number; stub `QrcodeVue` and assert its `value` prop
  follows the qrValue fallback chain.
- `tests/brand-tokens.test.ts` — read the three token files from disk:
  vardi family present, stock-indigo absent (whole repo), contrast
  (white on `#1D4ED8`) ≥ 4.5:1 computed in-test.

## Risks

- Hidden hardcoded hexes in `index.html`/`public/` (PWA theme-color) — the
  sweep covers them; test guards regressions.
- `qrcode.vue` in jsdom (canvas) — stubbed in tests; real render is browser.
- Dark theme uses the same primary — accepted (spec out-of-scope).
