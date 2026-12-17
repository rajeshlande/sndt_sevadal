/**
 * @docs ID card service trusts database validation
 * Issue / collect / replace / reissue flows rely on DB triggers and constraints
 * (migration 20260202_id_card_system_complete). Frontend stays thin; audit via id_card_transactions.
 * See ID_CARD_COMPLETE_GUIDE.md and vault note 05 - ID Card System.
 * @date 2026-02-02
 * @tags id-cards, supabase, validation
 */
import { supabase } from '@/lib/supabase'
import { getTodayIST } from '@/utils/dateUtils'
import type { IDCard, CreateIDCard, UpdateIDCardStatus, IDCardTransaction } from '@/types/idCard'

export class IDCardService {
  // Get all ID cards with optional filtering
  static async getIDCards(filters?: {
    member_id?: string
    status?: string
    search?: string
  }) {
    let query = supabase
      .from('id_cards')
      .select('*')
      .order('created_at', { ascending: false })

    if (filters?.member_id) {
      query = query.eq('member_id', filters.member_id)
    }

    if (filters?.status) {
      query = query.eq('status', filters.status)
    }

    if (filters?.search) {
      query = query.or(`full_name.ilike.%${filters.search}%,new_p_no.ilike.%${filters.search}%,card_number.ilike.%${filters.search}%`)
    }

    const { data, error } = await query

    return { data, error }
  }

  // Get single ID card by ID
  static async getIDCard(cardId: string) {
    const { data, error } = await supabase
      .from('id_cards')
      .select('*')
      .eq('id', cardId)
      .single()

    return { data, error }
  }

  // Issue new ID card - Database handles all validation
  static async issueCard(cardData: CreateIDCard) {
    console.log('Attempting to issue card:', {
      memberId: cardData.member_id,
      cardNumber: cardData.card_number
    })

    // Prepare clean data - database will validate everything
    const cleanCardData = {
      member_id: cardData.member_id,
      card_number: cardData.card_number?.trim(), // Trim whitespace
      qr_code: cardData.qr_code || `QR-${cardData.card_number?.trim()}`,
      full_name: cardData.full_name?.trim(),
      new_p_no: cardData.new_p_no?.trim(),
      contact_no: cardData.contact_no?.trim(),
      expiry_date: cardData.expiry_date || null,
      notes: cardData.notes?.trim(),
      gender: cardData.gender?.trim(),
      status: 'Issued' as const,
      issued_by: cardData.issued_by || null
    }

    // Let database handle all validation - just attempt the insert
    const { data, error } = await supabase
      .from('id_cards')
      .insert([cleanCardData])
      .select()
      .single()

    if (error) {
      console.error('Database validation failed:', error)
      
      // Check if this is a reissue scenario
      if (error.code === 'P0001' && error.message?.includes('Reissue detected')) {
        console.log('Reissue detected, attempting to reissue existing card...')
        
        // Extract card ID from error message
        const cardIdMatch = error.message.match(/ID: ([a-f0-9-]+)/)
        if (cardIdMatch) {
          const existingCardId = cardIdMatch[1]
          
          // Perform reissue
          const reissueResult = await this.reissueCard(existingCardId, {
            new_expiry_date: cardData.expiry_date,
            notes: 'Card reissued automatically after reissue detection',
            issued_by: cardData.issued_by // Pass through the original issued_by
          })
          
          if (reissueResult.error) {
            console.error('Auto-reissue failed:', reissueResult.error)
            return { data: null, error: reissueResult.error }
          }
          
          console.log('Card auto-reissued successfully:', reissueResult.data)
          return { data: reissueResult.data, error: null }
        }
      }
      
      // Return database error directly - it will have clear messages from our triggers
      return { data: null, error }
    }

    console.log('Card issued successfully:', data)
    return { data, error: null }
  }

  // Update card status - Database handles business rule validation
  static async updateCardStatus(cardId: string, updateData: UpdateIDCardStatus) {
    console.log('Updating card status:', { cardId, newStatus: updateData.status })

    // Prepare clean data
    const cleanUpdateData = {
      status: updateData.status,
      collected_by: updateData.collected_by?.trim(),
      collection_reason: updateData.collection_reason?.trim(),
      replacement_reason: updateData.replacement_reason?.trim(),
      notes: updateData.notes?.trim(),
      updated_at: new Date().toISOString()
    }

    // Let database trigger validate the status transition
    const { data, error } = await supabase
      .from('id_cards')
      .update(cleanUpdateData)
      .eq('id', cardId)
      .select()
      .single()

    if (error) {
      console.error('Status update failed:', error)
      return { data: null, error }
    }

    console.log('Card status updated successfully:', data)
    return { data, error: null }
  }

  // Replace lost/damaged card - Database handles validation
  static async replaceCard(cardId: string, replacementData: {
    new_card_number: string
    replacement_reason: string
    notes?: string
    issued_by?: string
  }) {
    console.log('Replacing card:', { cardId, newCardNumber: replacementData.new_card_number })

    // Step 1: Update old card to 'Replaced' status
    const { error: updateError } = await supabase
      .from('id_cards')
      .update({
        status: 'Replaced',
        replacement_reason: replacementData.replacement_reason.trim(),
        notes: replacementData.notes?.trim(),
        updated_at: new Date().toISOString()
      })
      .eq('id', cardId)

    if (updateError) {
      console.error('Failed to update old card:', updateError)
      return { data: null, error: updateError }
    }

    // Step 2: Get the old card details to create new card
    const { data: oldCard, error: fetchError } = await this.getIDCard(cardId)
    if (fetchError || !oldCard) {
      return { data: null, error: fetchError || new Error('Card not found') }
    }

    // Step 3: Issue new card - database will validate uniqueness
    const { data: newCard, error: issueError } = await this.issueCard({
      member_id: oldCard.member_id as string,
      card_number: replacementData.new_card_number.trim(),
      qr_code: `QR-${replacementData.new_card_number.trim()}`,
      full_name: oldCard.full_name as string,
      new_p_no: oldCard.new_p_no as string | undefined,
      contact_no: oldCard.contact_no as string | undefined,
      expiry_date: oldCard.expiry_date as string | undefined,
      gender: oldCard.gender as string | undefined,
      notes: `Replacement for card ${oldCard.card_number}. ${replacementData.notes || ''}`,
      issued_by: replacementData.issued_by || undefined
    })

    if (issueError) {
      console.error('Failed to issue replacement card:', issueError)
      return { data: null, error: issueError }
    }

    console.log('Card replaced successfully:', newCard)
    return { data: newCard, error: null }
  }

  // Delete ID card (soft delete by updating status)
  static async deleteCard(cardId: string) {
    const { data, error } = await supabase
      .from('id_cards')
      .update({ 
        status: 'Replaced',
        notes: 'Card deleted from system',
        updated_at: new Date().toISOString()
      })
      .eq('id', cardId)
      .select()
      .single()

    return { data, error }
  }

  // Get card transactions
  static async getCardTransactions(cardId?: string) {
    let query = supabase
      .from('id_card_transactions')
      .select('*')
      .order('created_at', { ascending: false })

    if (cardId) {
      query = query.eq('id_card_id', cardId)
    }

    const { data, error } = await query

    return { data, error }
  }

  // Get ID card statistics
  static async getIDCardStats() {
    const { data, error } = await supabase
      .from('id_cards')
      .select('status')

    if (error) {
      return { data: null, error }
    }

    const stats = {
      total_cards: data.length,
      issued_cards: data.filter(card => card.status === 'Issued').length,
      active_cards: data.filter(card => card.status === 'Active').length,
      collected_cards: data.filter(card => card.status === 'Collected').length,
      lost_cards: data.filter(card => card.status === 'Lost').length,
      damaged_cards: data.filter(card => card.status === 'Damaged').length,
      expired_cards: data.filter(card => card.status === 'Expired').length,
      replaced_cards: data.filter(card => card.status === 'Replaced').length
    }

    return { data: stats, error: null }
  }

  // Reissue a collected card (proper way to handle Collected → Issued)
  static async reissueCard(cardId: string, reissueData: {
    new_expiry_date?: string
    notes?: string
    issued_by?: string
  }) {
    console.log('Reissuing card:', { cardId })

    // Update the existing collected card to Issued status
    const { data, error } = await supabase
      .from('id_cards')
      .update({
        status: 'Issued',
        issue_date: getTodayIST(), // skills audit MW-1: local (IST) calendar date, not UTC
        expiry_date: reissueData.new_expiry_date || null,
        notes: reissueData.notes || 'Card reissued',
        issued_by: reissueData.issued_by || undefined,
        updated_at: new Date().toISOString()
      })
      .eq('id', cardId)
      .select()
      .single()

    if (error) {
      console.error('Reissue failed:', error)
      return { data: null, error }
    }

    console.log('Card reissued successfully:', data)
    return { data, error: null }
  }

  // Simple card number validation (basic frontend check)
  static validateCardNumber(cardNumber: string): boolean {
    const cleanNumber = cardNumber?.trim() || ''
    return cleanNumber.length > 0 && !cleanNumber.includes('[') && !cleanNumber.includes(']')
  }

  // Generate unique card number (helper function)
  static generateCardNumber(): string {
    const timestamp = Date.now().toString()
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0')
    return `ID-${timestamp}-${random}`
  }
}
