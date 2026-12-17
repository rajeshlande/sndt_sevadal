# Unslop Audit — Sevadal Attendance PWA

Methodology: **unslop** skill (references/signs.md sweep) — created by Damir
Sokolovsky ([@heydamir](https://x.com/heydamir)), <https://github.com/heydamir/unslop>,
licensed CC BY 4.0. Applied as fetched guidance (no bundle installed).

Date: 2026-12-17 · Scope: `src/**` (all screens: Login, Home, Attendance,
Members, Reports, Admin, ID Cards, Morning Satsang) · Evidence: source sweep
(screenshots not captured in this environment; live preview at :5173).

## Audit — every sign found (signs.md order)

### Surfaces and color
| # | Sign | Where |
|---|------|-------|
| S-1 | Purple-blue gradient (the canonical vibecoded pair `#667eea → #764ba2`) as a card default | `src/components/dashboard/AnalyticsCard.vue:130,155` — **and the component is dead code: 0 imports anywhere** |
| S-2 | Diagonal gradient on the hero card (`45deg, primary → primary-darken-1`) | `src/views/Home.vue:191` `.welcome-card` |

No glows, no radial washes, no glass cards, no neon borders (U-4 cleanup holds).

### Type
Clean. No weights ≥800, no uppercase tracked labels, no negative tracking, no
italic-for-emphasis, sizes on the Vuetify scale.

### Icons
| # | Sign | Where |
|---|------|-------|
| I-1 | Emoji as status marks in the attendance matrix/tally (`✅`, `🟦`, `❌`) | `src/views/AttendanceReport.vue:731-737` (matrix cell helper) |

All other icons = one icon set (mdi), consistent sizes.

### Spacing
Clean. Utilities on the 4px scale; no arbitrary values found.

### Copy
| # | Sign | Where |
|---|------|-------|
| C-1 | Wordy placeholders with trailing `...` (8×) — e.g. "Scan QR code or enter manually...", "Search by card number or scan QR code...", "Any additional information about the card collection..." | `QRScannerDialog.vue:51`, `CardCollectForm.vue:20,98`, `CardIssueForm.vue:8,151`, `IDCardOperations.vue:510` + 2 more |

No greeting headlines, no exclamation marks, no hype words, no fake data,
change figures carry references (`monthlyGrowth` labelled). Login headline is
plain and product-specific ("Sign in to continue to Sevadal").

### Components
Clean. Status chips are functional; the one `v-badge` is a quiet inline filter
count; stat cards show number + label + referenced change (no sparkline spam);
no pill-everything, no `New ✨` badges, no rainbow charts.

### Landing pages / heroes
Clean (app, not a landing page). Login is a plain card — nothing stacked.

### Visuals
Clean. No blobs/orbs/stock robots; the product's real visual (ID card with QR)
already carries identity.

### Motion
Clean. No `animate-pulse`/`ping`, no `transition-all`/`hover:scale`, no flying-in.

## Polish fixes applied (2026-12-17, option a — approved)

- **S-1** → `AnalyticsCard.vue` deleted (dead code, 0 refs — the vibecoded
  gradient default left with it).
- **S-2** → `.welcome-card` flattened to `rgb(var(--v-theme-primary))` (solid).
- **I-1** → emoji marks replaced with mdi line icons (`mdi-check`/`mdi-close`,
  one size); the chip colors (success/primary/error) carry the three states.
- **C-1** → 8 placeholders shortened, no trailing dots ("Scan QR or enter
  code", "Search member", "Notes (optional)", …).

Re-check after fixes: 0 gradients · 0 UI emoji · 0 wordy placeholders ·
gates green (0 TS, 39/39, build OK). No palette/type/layout changes.

## Verdict

**Light slop — polish mode.** A mostly designed app with four leftover signs
(one of them literally dead code). Per the skill: fix only what the audit
found; keep the palette, type, layout and visual; bigger ideas go below as
suggestions.

## Direction (from the product itself)

- **Product.** Mark and report Sevadal seva attendance on phones at SNDT
  events; manage members, duty rosters and ID cards.
- **Character.** Calm, exact, a little warm — used standing up, in a hurry, by
  volunteers.
- **World.** The register and the badge: ruled attendance books, printed ID
  cards with QR codes, the Sevadal's uniform blue.
- **Moments.** The ID card (the real product object, QR and all) and the
  attendance grid — the two places richness belongs. Everything else quiet.
- **Signature detail.** The QR code — scanner, printed card, plain technical
  mark; never decorative.

## Suggestions — APPLIED 2026-12-17 (spec 003, owner-picked)

1. **Accent**: royal vardi blue `#1D4ED8` (light `#4B74E8`, dark `#1A3FB0`)
   replaced Sneat's stock indigo across all token surfaces; guard test locks
   the sweep + WCAG contrast (white on base ≈ 6.7:1).
2. **ID-card moment**: `IDCardPreview.vue` (PVC 1.586 ratio, vardi-blue band,
   initials monogram, QR via qrcode.vue, mono card number, layered shadow +
   hairline) renders in the card-issue flow when a member is selected.

### Suggestions (original text, kept for the record)

1. **Template default primary.** `#696cff` is Sneat's stock indigo — the app's
   whole accent is a template nobody chose. A Sevadal blue drawn from the
   vardi would make the product recognisable (one-token change in
   `sneat-theme.scss`, all screens follow).
2. **One bright moment.** The ID-card preview could be the "one polished
   thing" per screen rule — a rendered card with real weight and shadow on
   the ID Cards screen.
