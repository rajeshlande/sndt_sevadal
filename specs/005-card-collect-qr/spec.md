# Spec 005 — QR card-collect scoping (backlog 2.9)

**Date**: 2026-12-16 · **Status**: approved (owner decisions below) · **Type**: UX/flow parity + correctness

## Problem

The card-reclaim ("collect") flow accepts QR scans, but its resolution
behavior diverges from the issue flow and has no state safety:

1. **Payload asymmetry** — `CardIssueForm` resolves a scanned payload
   against `id_cards.qr_code` then `sevadal_members.qr_code`;
   `CardCollectForm` matches **raw `id_cards.qr_code` only**. A member QR,
   a URL-wrapped payload (`…?qr_code=…`), or a member-id UUID fails at
   collect with "Card not found".
2. **No state guard** — any card loads into the collect form regardless of
   status; the DB trigger `validate_id_card_status_transition` rejects the
   write later with a raw SQL error.
3. **`collected_by` contradiction** — the field is prefilled with the card
   *holder's* name while its placeholder says "Name of person who
   collected the card" (the reclaimer).
4. **Dead scanner path** — both forms carry an unused `startQRScan()`
   camera-direct implementation (`utils/qrScanner`) alongside the
   `QRScannerDialog` the button actually opens.

## Owner decisions (ask_user, 2026-12-16)

| # | Decision |
|---|---|
| D1 | **Mirror the issue-form chain** with URL-payload unwrapping + UUID fallback — one scanner behavior for both forms |
| D2 | **Reject wrong-state scans in the UI**, naming the card's current status; form untouched |
| D3 | **`collected_by` = the reclaimer** (officer), prefilled with the logged-in user's display name |
| D4 | **Full depth**: spec + implement + gates + commit (specs/004 pattern) |

## User stories

- **US1** — As an officer reclaiming a card, I scan the card QR, a member
  QR, a URL-wrapped QR, or paste/scan a member-id UUID, and the right card
  loads into the collect form every time.
- **US2** — When the scanned card is not collectable, I see which status it
  is in and the form stays untouched.
- **US3** — "Collected By" records me (the reclaimer), not the member.

## Requirements

- **FR1** Shared resolver (`src/utils/qrResolve.ts`): normalize payload
  (extract `qr_code=` from URL-ish values, trim), then resolve
  `id_cards.qr_code` → `sevadal_members.qr_code` → `sevadal_members.id`
  (UUID fallback). Used by **both** forms.
- **FR2** Collect-form state guard: only `Issued`/`Active` cards may load
  (matches `validate_id_card_status_transition`: Issued→Collected,
  Active→Collected). Otherwise: `Card cannot be collected — current status:
  {status}. Only Issued or Active cards can be collected.` and no mutation.
- **FR3** Collect-form member-QR path: a resolved member with no direct
  card match resolves to that member's most recent `Issued`/`Active` card
  (`id_cards.member_id`); none → `No issued card to collect for {name}`.
- **FR4** `collected_by` prefilled from `authStore.profile?.full_name ||
  user.user_metadata?.full_name` (AppLayout's display-name pattern), never
  the holder's name.
- **FR5** Both forms keep their existing branch semantics on top of the
  resolver (issue: issued→`trigger-collection` confirm, else reissue path;
  collect: guard + load).
- **FR6** Dead `startQRScan()` + unused `QRScanner`/`isCameraAvailable`
  imports removed from both forms (`utils/qrScanner` itself stays —
  `QRScannerDialog` uses it).

## Out of scope

- QR **generation** formats (QRCodeManagement) and label/ID-card layout.
- Database/schema changes — none; the DB trigger already encodes the state
  machine.
- Issue-form UX redesign beyond the resolver swap; i18n migration (backlog
  3.5).

## Success criteria

1. Resolution parity: every payload the issue form accepts, the collect
  form accepts (plus UUID fallback for both).
2. Wrong-state scan → named-status message, form untouched.
3. `collected_by` prefill = logged-in user.
4. Zero dead scanner code in both forms.
5. Gates: `vue-tsc` 0 errors · all tests pass (incl. new
  `tests/qrResolve.test.ts`) · `npm run build` OK.
