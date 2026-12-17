# Spec 003 — Brand accent + ID-card moment

Status: approved 2026-12-17 (owner: royal vardi blue #1D4ED8 · card in issue flow)
Process: github/spec-kit SDD · Source: `docs/audits/UNSLOP_AUDIT.md` suggestions 1–2

## Why

The app wears Sneat's stock template indigo (`#696cff`) — an accent nobody
chose (unslop audit, suggestion 1). And the product's real object, the Sevadal
ID card with its QR code, has **no visual existence** in the app: the ID Cards
screen is forms and stats. The unslop Direction names the card and the
attendance grid as the two moments where richness belongs.

## What changes

1. **R1 — Vardi-blue accent.** One accent token family replaces the stock
   indigo across every color role: base `#1D4ED8`, light `#4B74E8`,
   dark `#1A3FB0`, rgb `29, 78, 216` (owner-picked, 2026-12-17).
2. **R2 — ID-card bright moment.** A reusable `IDCardPreview.vue` renders the
   member's card (PVC proportions, monogram, QR, mono card number) with real
   weight and a hairline — shown in the card-issue flow when a member is
   selected.

## Requirements

- **R1.1** `src/styles/tokens.ts` (light + dark), `tokens.css`, and
  `sneat-theme.scss` (`--sneat-primary{,-light,-dark,-rgb}`) carry the vardi
  family; nothing else hardcodes an accent.
- **R1.2** Zero occurrences of the stock trio `#696cff / #8084ff / #5f61e6`
  (and rgb `105, 108, 255`) in `src/`, `index.html`, `public/`.
- **R1.3** White on base ≥ 4.5:1 (WCAG AA normal text) — locked by test.
- **R2.1** `IDCardPreview.vue`: props `member` (+ optional `qrValue`);
  PVC ratio ≈ 1.586:1; name (500), meta line (designation · unit · zone,
  whatever exists), initials monogram, QR via `qrcode.vue` (existing dep),
  card number in mono; brand band in the vardi blue; layered shadow + 1px
  hairline; quiet chrome, the card is the one bright element.
- **R2.2** Issue flow (`CardIssueForm`): preview renders when `selectedMember`
  is set; QR value = issued `qr_code` → member `qr_code` → member id.
- **R2.3** Component test: renders member data + QR value; token test guards
  R1.1–R1.3.

## Success criteria

- Accent sweep: 0 stock-indigo hits in the repo.
- Contrast test green (white on `#1D4ED8` ≈ 6.7:1).
- Card preview visible in the issue flow after selecting a member.
- Gates: 0 TS errors · all tests green · build OK.

## Out of scope

Print/PVC export layout (option c, declined); member-profile placement
(option b, declined); dark-theme-specific primary (same base in both themes);
any palette/type/layout change beyond the accent and the card.
