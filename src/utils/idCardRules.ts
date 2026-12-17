/**
 * ID-card status-transition rules — pure client-side mirror of the DB trigger
 * rules documented in schema.sql §5.2 / §6.2.
 *
 * The database remains the enforcement point (triggers + unique indexes); this
 * module exists so the UI can pre-validate before an RPC and so the rules are
 * unit-testable. If a rule changes in schema.sql, change it here too
 * (tests/id-card-rules.test.ts documents the matrix).
 */

export type IdCardStatus = 'Issued' | 'Active' | 'Collected' | 'Lost' | 'Damaged' | 'Expired' | 'Replaced'

/** Allowed transitions, mirroring `prevent_status_regression()` in schema.sql. */
const ALLOWED_TRANSITIONS: Record<IdCardStatus, IdCardStatus[]> = {
  Issued: ['Issued', 'Collected'],
  Active: ['Active', 'Collected', 'Lost', 'Damaged', 'Expired'],
  Collected: ['Collected', 'Issued'], // 'Issued' here means a reissue (needs active-check)
  Lost: ['Lost', 'Damaged', 'Replaced'],
  Damaged: ['Lost', 'Damaged', 'Replaced'],
  // Per DB comment: "Expired, Replaced → Any (no restrictions for reissue)"
  Expired: ['Issued', 'Active', 'Collected', 'Lost', 'Damaged', 'Expired', 'Replaced'],
  Replaced: ['Issued', 'Active', 'Collected', 'Lost', 'Damaged', 'Expired', 'Replaced']
}

export function canTransitionIdCardStatus(from: IdCardStatus, to: IdCardStatus): boolean {
  return (ALLOWED_TRANSITIONS[from] ?? []).includes(to)
}

/** Collected → Issued is a reissue (DB additionally enforces one active card). */
export function isReissue(from: IdCardStatus, to: IdCardStatus): boolean {
  return from === 'Collected' && to === 'Issued'
}

/** Statuses a volunteer can hold a card in (one per member, DB-enforced). */
export function isActiveCardStatus(status: IdCardStatus): boolean {
  return status === 'Issued' || status === 'Active'
}

/** Statuses eligible for reissue flows (RPC `upsert_id_card_record`). */
export function isReissueSourceStatus(status: IdCardStatus): boolean {
  return ['Lost', 'Damaged', 'Expired', 'Replaced'].includes(status)
}
