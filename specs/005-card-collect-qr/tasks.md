# Tasks 005 — QR card-collect scoping

## Implementation

- [x] T001 `src/utils/qrResolve.ts` — `looksLikeQRPayload`,
      `normalizeQRPayload`, `resolveQR` (card QR → member QR → member-id
      UUID), all `.maybeSingle()`.
- [x] T002 `CardCollectForm.vue` — resolver-driven `searchByQRCode`;
      FR2 state guard (Issued/Active) with named-status message;
      FR3 member→card lookup; FR4 reclaimer prefill;
      `.maybeSingle()` card-number search + not-found message.
- [x] T003 `CardIssueForm.vue` — swap `searchByQRCode`/`searchMembers`
      onto the resolver (`looksLikeQRPayload`), branch semantics
      preserved (trigger-collection confirm / reissue / selectMember).
- [x] T004 Dead-code removal in both forms — `startQRScan()`, unused
      `QRScanner`/`isCameraAvailable`/`isMobileDevice` imports
      (`utils/qrScanner` kept for `QRScannerDialog`).
- [x] T005 `tests/qrResolve.test.ts` — normalize/looksLike unit tests +
      `resolveQR` order test with mocked supabase.
- [x] T006 Gates + release — vitest all green · `vue-tsc` 0 errors ·
      build OK · version 0.11.0 · commit.

## Definition of done

- Scan parity: collect accepts everything issue accepts (plus UUID
  fallback for both).
- Wrong-state scan names the status and leaves the form untouched.
- `collected_by` prefills the logged-in user.
- No dead scanner code; all gates green.

## Implementation notes (2026-12-16)

- Resolver `src/utils/qrResolve.ts`: normalize (`?qr_code=`/`&qr_code=`
  unwrap) → id_cards.qr_code → sevadal_members.qr_code → sevadal_members.id
  (UUID). Both forms now share it; the issue form gained URL + UUID
  resolution it never had.
- Collect guard uses the DB trigger's real collectable set
  (`Issued`/`Active` from validate_id_card_status_transition); the
  spec's example status "Destroyed" does not exist in the state machine.
- Member-QR at collect resolves to the member's newest collectable card.
- Dead `startQRScan()` + `QRScanner`/`isCameraAvailable`/`isMobileDevice`
  imports removed from both forms (utils/qrScanner kept — QRScannerDialog).
- Gates: vue-tsc 0 errors · 65/65 tests (11 new in tests/qrResolve.test.ts)
  · build OK. Version 0.11.0.
