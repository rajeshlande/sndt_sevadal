/**
 * ID-card business-rule tests — documents the transition matrix enforced by
 * `prevent_status_regression()` in schema.sql (§6.2). Keep in sync with
 * src/utils/idCardRules.ts and the DB trigger.
 */
import { describe, it, expect } from 'vitest'
import {
  canTransitionIdCardStatus,
  isReissue,
  isActiveCardStatus,
  isReissueSourceStatus,
  type IdCardStatus
} from '@/utils/idCardRules'

const ALL: IdCardStatus[] = ['Issued', 'Active', 'Collected', 'Lost', 'Damaged', 'Expired', 'Replaced']

describe('canTransitionIdCardStatus', () => {
  it.each([
    ['Issued', 'Issued'],
    ['Issued', 'Collected'],
    ['Active', 'Collected'],
    ['Active', 'Lost'],
    ['Active', 'Damaged'],
    ['Active', 'Expired'],
    ['Collected', 'Issued'], // reissue
    ['Lost', 'Replaced'],
    ['Damaged', 'Replaced'],
    ['Expired', 'Issued'],
    ['Replaced', 'Active']
  ] as [IdCardStatus, IdCardStatus][])('allows %s → %s', (from, to) => {
    expect(canTransitionIdCardStatus(from, to)).toBe(true)
  })

  it.each([
    ['Issued', 'Active'],
    ['Issued', 'Lost'],
    ['Issued', 'Expired'],
    ['Active', 'Issued'],
    ['Collected', 'Lost'],
    ['Collected', 'Replaced'],
    ['Lost', 'Active'],
    ['Lost', 'Collected'],
    ['Damaged', 'Active'],
    ['Damaged', 'Collected']
  ] as [IdCardStatus, IdCardStatus][])('blocks regression/invalid %s → %s', (from, to) => {
    expect(canTransitionIdCardStatus(from, to)).toBe(false)
  })

  it('Expired and Replaced may transition to anything (reissue path)', () => {
    for (const to of ALL) {
      expect(canTransitionIdCardStatus('Expired', to)).toBe(true)
      expect(canTransitionIdCardStatus('Replaced', to)).toBe(true)
    }
  })

  it('never allows a transition from an unknown status', () => {
    expect(canTransitionIdCardStatus('Bogus' as IdCardStatus, 'Issued')).toBe(false)
  })
})

describe('helper predicates', () => {
  it('classifies reissues', () => {
    expect(isReissue('Collected', 'Issued')).toBe(true)
    expect(isReissue('Lost', 'Replaced')).toBe(false)
    expect(isReissue('Issued', 'Collected')).toBe(false)
  })

  it('classifies active-card statuses (one-per-member rule)', () => {
    expect(isActiveCardStatus('Issued')).toBe(true)
    expect(isActiveCardStatus('Active')).toBe(true)
    for (const s of ['Collected', 'Lost', 'Damaged', 'Expired', 'Replaced'] as IdCardStatus[]) {
      expect(isActiveCardStatus(s)).toBe(false)
    }
  })

  it('classifies reissue source statuses', () => {
    for (const s of ['Lost', 'Damaged', 'Expired', 'Replaced'] as IdCardStatus[]) {
      expect(isReissueSourceStatus(s)).toBe(true)
    }
    for (const s of ['Issued', 'Active', 'Collected'] as IdCardStatus[]) {
      expect(isReissueSourceStatus(s)).toBe(false)
    }
  })
})
