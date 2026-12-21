/**
 * specs/005 — QR resolution unit tests (FR1).
 * The shared resolver is the single scanner behavior for both the card
 * issue and card collect flows; these tests pin the payload normalization
 * and the resolution order.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'

const h = vi.hoisted(() => {
  interface Route {
    table: string
    column: string
    value: string
    data: unknown
  }
  const routes: Route[] = []
  const from = vi.fn((table: string) => ({
    select: () => ({
      eq: (column: string, value: string) => ({
        maybeSingle: async () => {
          const hit = routes.find(r => r.table === table && r.column === column && r.value === value)
          return { data: hit ? hit.data : null }
        }
      })
    })
  }))
  return { routes, from }
})

vi.mock('@/lib/supabase', () => ({ supabase: { from: h.from } }))

import { normalizeQRPayload, looksLikeQRPayload, resolveQR } from '@/utils/qrResolve'

beforeEach(() => {
  h.routes.length = 0
  h.from.mockClear()
})

describe('normalizeQRPayload', () => {
  it('keeps bare values as-is (trimmed)', () => {
    expect(normalizeQRPayload('  abc123  ')).toBe('abc123')
    expect(normalizeQRPayload('9f8b7c6d-1111-2222-3333-444455556666')).toBe('9f8b7c6d-1111-2222-3333-444455556666')
  })

  it('extracts qr_code from URL-style payloads', () => {
    expect(normalizeQRPayload('https://sevadal.example/qr?qr_code=abc123')).toBe('abc123')
    expect(normalizeQRPayload('https://x.example/?a=1&qr_code=zz-99')).toBe('zz-99')
    expect(normalizeQRPayload('sevadal://checkin?qr_code=abc%2F123')).toBe('abc/123')
  })

  it('ignores unrelated URLs without qr_code', () => {
    expect(normalizeQRPayload('https://x.example/qr?id=5')).toBe('https://x.example/qr?id=5')
  })
})

describe('looksLikeQRPayload', () => {
  it('detects UUIDs, URL payloads, and long encoded strings', () => {
    expect(looksLikeQRPayload('9f8b7c6d-1111-2222-3333-444455556666')).toBe(true)
    expect(looksLikeQRPayload('https://x.example/?qr_code=a')).toBe(true)
    expect(looksLikeQRPayload('x'.repeat(21))).toBe(true)
  })

  it('rejects ordinary search text', () => {
    expect(looksLikeQRPayload('Ramesh')).toBe(false)
    expect(looksLikeQRPayload('CN-2024-01')).toBe(false)
    expect(looksLikeQRPayload('')).toBe(false)
  })
})

describe('resolveQR', () => {
  it('resolves a card QR first (id_cards.qr_code)', async () => {
    h.routes.push({ table: 'id_cards', column: 'qr_code', value: 'card-1', data: { id: 'c1', status: 'Issued' } })
    const r = await resolveQR('card-1')
    expect(r.card).toMatchObject({ id: 'c1' })
    expect(r.member).toBeUndefined()
    expect(h.from).toHaveBeenCalledWith('id_cards')
  })

  it('falls back to member QR (sevadal_members.qr_code)', async () => {
    h.routes.push({ table: 'sevadal_members', column: 'qr_code', value: 'mem-1', data: { id: 'm1', full_name: 'Asha' } })
    const r = await resolveQR('mem-1')
    expect(r.member).toMatchObject({ id: 'm1' })
    expect(r.card).toBeUndefined()
  })

  it('falls back to member id for UUID payloads', async () => {
    const uuid = '9f8b7c6d-1111-2222-3333-444455556666'
    h.routes.push({ table: 'sevadal_members', column: 'id', value: uuid, data: { id: uuid, full_name: 'Ravi' } })
    const r = await resolveQR(uuid)
    expect(r.member).toMatchObject({ id: uuid })
  })

  it('resolves URL-wrapped payloads through normalization', async () => {
    h.routes.push({ table: 'id_cards', column: 'qr_code', value: 'abc123', data: { id: 'c9', status: 'Active' } })
    const r = await resolveQR('https://sevadal.example/qr?qr_code=abc123')
    expect(r.card).toMatchObject({ id: 'c9' })
  })

  it('reports a shared not-found error for unknown payloads', async () => {
    const r = await resolveQR('nope')
    expect(r.error).toBe('No member or card found with this QR code')
    expect(r.card).toBeUndefined()
    expect(r.member).toBeUndefined()
  })

  it('does not try the id fallback for non-UUID payloads', async () => {
    await resolveQR('not-a-uuid')
    const tables = h.from.mock.calls.map(c => c[0])
    expect(tables).toEqual(['id_cards', 'sevadal_members'])
  })
})
