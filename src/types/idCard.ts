export interface IDCard {
  id: string
  member_id: string
  card_number: string
  qr_code: string
  full_name: string
  new_p_no?: string
  contact_no?: string
  issue_date: string
  expiry_date?: string
  status: 'Issued' | 'Active' | 'Collected' | 'Lost' | 'Damaged' | 'Expired' | 'Replaced'
  issued_by?: string
  collected_date?: string
  collected_by?: string                    // Name of person who collected the card
  collection_reason?: string
  replacement_reason?: string
  notes?: string
  gender?: string                           // Gender of the card holder
  created_at: string
  updated_at: string
}

export interface IDCardTransaction {
  id: string
  id_card_id: string
  transaction_type: 'Issued' | 'Collected' | 'Lost' | 'Damaged' | 'Replaced' | 'Renewed'
  transaction_date: string
  performed_by?: string
  full_name: string
  new_p_no?: string
  notes?: string
  old_status?: string
  new_status?: string
  created_at: string
}

export interface IDCardStats {
  total_cards: number
  issued_cards: number
  active_cards: number
  collected_cards: number
  lost_cards: number
  damaged_cards: number
  expired_cards: number
  replaced_cards: number
}

export interface CreateIDCard {
  member_id: string
  card_number?: string
  qr_code: string
  full_name: string
  new_p_no?: string
  contact_no?: string
  expiry_date?: string
  notes?: string
  collected_by?: string
  gender?: string
  issued_by?: string
}

export interface UpdateIDCardStatus {
  status: 'Collected' | 'Lost' | 'Damaged' | 'Expired' | 'Replaced' | 'Issued'
  collection_reason?: string
  replacement_reason?: string
  notes?: string
  collected_by?: string
  collected_date?: string
}

export interface CreateTransaction {
  id_card_id: string
  transaction_type: 'Issued' | 'Collected' | 'Lost' | 'Damaged' | 'Replaced' | 'Renewed'
  full_name: string
  new_p_no?: string
  notes?: string
  old_status?: string
  new_status?: string
}
