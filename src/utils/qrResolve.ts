/**
 * Shared QR scan resolution (specs/005, FR1) — one scanner behavior for
 * the card issue and card collect flows.
 *
 * Resolution order after payload normalization:
 *   1. id_cards.qr_code        → the card itself
 *   2. sevadal_members.qr_code → the member
 *   3. sevadal_members.id      → the member (QR encodes the UUID directly)
 *
 * All lookups use maybeSingle() — zero rows is an outcome, not an error.
 */
import { supabase } from '@/lib/supabase'
import type { IDCard } from '@/types/idCard'

export interface QRMember {
  id: string
  full_name: string
  qr_code?: string | null
  [key: string]: unknown
}

export interface QRResolution {
  card?: IDCard
  member?: QRMember
  error?: string
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** True when free text should be treated as a scanned/pasted QR payload. */
export function looksLikeQRPayload(query: string): boolean {
  return !!query && (
    UUID_RE.test(query) ||
    query.includes('qr_code=') ||
    query.length > 20
  )
}

/** Extract the identifier from bare values and URL-wrapped (?qr_code=…) payloads. */
export function normalizeQRPayload(raw: string): string {
  const value = raw.trim()
  const match = value.match(/[?&]qr_code=([^&#\s]+)/)
  return match ? decodeURIComponent(match[1]) : value
}

export async function resolveQR(raw: string): Promise<QRResolution> {
  const value = normalizeQRPayload(raw)

  // 1) Card QR
  const { data: card } = await supabase
    .from('id_cards')
    .select('*')
    .eq('qr_code', value)
    .maybeSingle()
  if (card) return { card: card as IDCard }

  // 2) Member QR
  const { data: member } = await supabase
    .from('sevadal_members')
    .select('*')
    .eq('qr_code', value)
    .maybeSingle()
  if (member) return { member: member as QRMember }

  // 3) UUID fallback — the QR payload encodes the member id (spec 003 chain)
  if (UUID_RE.test(value)) {
    const { data: byId } = await supabase
      .from('sevadal_members')
      .select('*')
      .eq('id', value)
      .maybeSingle()
    if (byId) return { member: byId as QRMember }
  }

  return { error: 'No member or card found with this QR code' }
}
