# Plan 005 — QR card-collect scoping

## Approach

Extract the scan-resolution behavior into one small, testable module and
put each form's policy (collect guard vs issue branches) on top of it.

### 1. `src/utils/qrResolve.ts` (new)

- `looksLikeQRPayload(query)` — the existing heuristic (UUID / `qr_code=` /
  length > 20) lifted from the two forms.
- `normalizeQRPayload(raw)` — trim; if the value carries `?qr_code=` /
  `&qr_code=`, return the decoded capture; else the raw value.
- `resolveQR(raw)` — normalize, then try in order:
  1. `id_cards.qr_code = value` → `{ card }`
  2. `sevadal_members.qr_code = value` → `{ member }`
  3. `sevadal_members.id = value` (UUID only) → `{ member }`
  else `{ error: 'No member or card found with this QR code' }`.
  All lookups use `.maybeSingle()` (no throw on 0/1 rows).

### 2. `CardCollectForm.vue`

- `searchByQRCode` → `resolveQR`:
  - `card` → FR2 guard (`Issued`/`Active` collectable) → `Object.assign`
    (kept: the established prop-mutation pattern; guard runs first so the
    "form untouched" promise holds).
  - `member` → FR3 card-by-member lookup (newest collectable first) →
    same guard/load; none → named message.
  - `error` → show it.
- `searchCard` heuristic → `looksLikeQRPayload`; card_number lookup uses
  `.maybeSingle()` with a proper not-found message.
- `onMounted` prefill → FR4 reclaimer name.
- Remove `startQRScan` + `QRScanner`/`isCameraAvailable` import
  (`scanning` ref retained if the template binds it, else removed).

### 3. `CardIssueForm.vue`

- `searchByQRCode` internals → `resolveQR`, branch logic unchanged
  (issued/active → confirm → `trigger-collection`; other status → member
  lookup → reissue notice; member → `selectMember`).
- `searchMembers` heuristic → `looksLikeQRPayload`.
- Remove `startQRScan` + unused `QRScanner`/`isCameraAvailable`/
  `isMobileDevice` imports (check template bindings first).

### 4. Tests — `tests/qrResolve.test.ts`

- `normalizeQRPayload`: bare value, URL `?qr_code=`, URL `&qr_code=`,
  encoding, whitespace.
- `looksLikeQRPayload`: UUID, URL, long string, plain name.
- `resolveQR` order + fallback with `vi.mock('@/lib/supabase')` (same mock
  style as the existing service tests).

## Files touched

| File | Change |
|---|---|
| `src/utils/qrResolve.ts` | new — shared resolution |
| `src/components/idCards/CardCollectForm.vue` | resolver + guard + prefill + dead-code removal |
| `src/components/idCards/CardIssueForm.vue` | resolver swap + dead-code removal |
| `tests/qrResolve.test.ts` | new — unit tests |
| `package.json` / `vite.config.ts` | version 0.11.0 |

## Risks

- **Multiple collectable cards per member** (member has Issued + Active):
  resolve newest first (`order created_at desc`); acceptable for the
  current one-card-per-member reality, and the DB trigger enforces the
  real state machine afterwards.
- **Prop mutation** (`Object.assign(props.card, …)`) is an existing
  anti-pattern kept deliberately to avoid touching the parent contract —
  noted, not fixed here.
- **URL payload varieties**: only `qr_code=` captures are unwrapped; other
  encodings fall through to raw matching exactly like today's issue form.
