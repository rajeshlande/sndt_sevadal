/**
 * Unit tests for QRService pure parsing logic (no network / no DB).
 */
import { describe, it, expect, vi } from 'vitest'

// qrService imports the Supabase client at module scope — stub it so pure
// parsing tests don't need a client or env vars.
vi.mock('@/lib/supabase', () => ({ supabase: { from: vi.fn() } }))

import { QRService } from '@/services/qrService'

describe('QRService.parseQRCode', () => {
  it('parses a valid JSON QR payload', () => {
    const payload = {
      member_id: 'b1c2d3e4-0000-0000-0000-000000000000',
      full_name: 'Priya Deshmukh',
      new_p_no: 'A-001234',
      timestamp: 1765000000000,
      signature: 'sig-abc'
    }
    const parsed = QRService.parseQRCode(JSON.stringify(payload))
    expect(parsed).not.toBeNull()
    expect(parsed!.member_id).toBe(payload.member_id)
    expect(parsed!.full_name).toBe(payload.full_name)
    expect(parsed!.new_p_no).toBe('A-001234')
    expect(parsed!.timestamp).toBe(1765000000000)
    expect(parsed!.signature).toBe('sig-abc')
  })

  it('drops unknown fields and keeps only the contract shape', () => {
    const parsed = QRService.parseQRCode(
      JSON.stringify({ member_id: 'id-1', full_name: 'A B', evil: 'x', role: 'admin' })
    )
    expect(parsed).toEqual({ member_id: 'id-1', full_name: 'A B', new_p_no: undefined, timestamp: undefined, signature: undefined })
  })

  it('returns null when member_id is missing', () => {
    expect(QRService.parseQRCode(JSON.stringify({ full_name: 'A B' }))).toBeNull()
  })

  it('returns null when full_name is missing', () => {
    expect(QRService.parseQRCode(JSON.stringify({ member_id: 'id-1' }))).toBeNull()
  })

  it('returns null for empty required fields', () => {
    expect(QRService.parseQRCode(JSON.stringify({ member_id: '', full_name: '' }))).toBeNull()
  })

  it('returns null for non-JSON raw QR values', () => {
    expect(QRService.parseQRCode('RAW-QR-VALUE-12345')).toBeNull()
    expect(QRService.parseQRCode('')).toBeNull()
  })

  it('returns null for malformed JSON', () => {
    expect(QRService.parseQRCode('{"member_id": ')).toBeNull()
  })
})
