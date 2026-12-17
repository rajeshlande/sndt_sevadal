# Tasks 003 — Brand accent + ID-card moment

Format: [ID] [P?] [Story] · ✅ = done

- [x] T001 [P1] [R1] Swap accent family in tokens.ts (light+dark), tokens.css, sneat-theme.scss
- [x] T002 [P1] [R1] Repo sweep: zero stock-indigo (#696cff/#8084ff/#5f61e6/105,108,255) in src/, index.html, public/
- [x] T003 [P1] [R1] tests/brand-tokens.test.ts — token presence + sweep + WCAG contrast ≥ 4.5:1
- [x] T004 [P2] [R2] IDCardPreview.vue — PVC card: band, monogram, name/meta, mono number, QR (qrcode.vue), hairline + layered shadow
- [x] T005 [P2] [R2] Wire preview into CardIssueForm issue flow (selectedMember; qr_value fallback chain)
- [x] T006 [P2] [R2] tests/id-card-preview.test.ts — renders member data + QR value chain (QrcodeVue stubbed)
- [x] T007 [P3] Gates (0 TS · tests · build) + docs (UNSLOP_AUDIT suggestions marked applied) + commit
