import { supabase } from '@/lib/supabase'
import type { 
  IDCard, 
  IDCardTransaction, 
  IDCardStats,
  CreateIDCard,
  UpdateIDCardStatus,
  CreateTransaction 
} from '@/types/idCard'

export class IDCardService {
  // Get all ID cards with pagination and search
  static async getIDCards(
    page: number = 1,
    limit: number = 10,
    searchQuery: string = '',
    statusFilter: string = ''
  ) {
    let query = supabase
      .from('id_cards')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })

    // Apply search filter
    if (searchQuery) {
      query = query.or(
        `card_number.ilike.%${searchQuery}%,full_name.ilike.%${searchQuery}%,new_p_no.ilike.%${searchQuery}%,contact_no.ilike.%${searchQuery}%`
      )
    }

    // Apply status filter
    if (statusFilter) {
      query = query.eq('status', statusFilter)
    }

    // Apply pagination
    const from = (page - 1) * limit
    const to = from + limit - 1
    query = query.range(from, to)

    const { data, error, count } = await query

    if (error) {
      console.error('Error fetching ID cards:', error)
      return { data: [], error, count: 0 }
    }

    return { data: data || [], error: null, count: count || 0 }
  }

  // Get single ID card by ID
  static async getIDCard(id: string) {
    const { data, error } = await supabase
      .from('id_cards')
      .select('*')
      .eq('id', id)
      .limit(1)
      .maybeSingle()

    if (error) {
      console.error('Error fetching ID card:', error)
      return { data: null, error }
    }

    return { data, error: null }
  }

  // Get ID card by card number
  static async getIDCardByNumber(cardNumber: string) {
    const { data, error } = await supabase
      .from('id_cards')
      .select('*')
      .eq('card_number', cardNumber)
      .limit(1)
      .maybeSingle()

    if (error) {
      console.error('Error fetching ID card by number:', error)
      return { data: null, error }
    }

    return { data, error: null }
  }

  // Get ID card by QR code
  static async getIDCardByQRCode(qrCode: string) {
    const { data, error } = await supabase
      .from('id_cards')
      .select('*')
      .eq('qr_code', qrCode)
      .limit(1)
      .maybeSingle()

    if (error) {
      console.error('Error fetching ID card by QR code:', error)
      return { data: null, error }
    }

    return { data, error: null }
  }

  // Issue new ID card (or reissue collected card)
  static async issueCard(cardData: CreateIDCard) {
    // Fetch member gender first
    const { data: memberData, error: memberError } = await supabase
      .from('sevadal_members')
      .select('gender')
      .eq('id', cardData.member_id)
      .single()
    
    if (memberError) {
      console.error('Error fetching member gender:', memberError)
    }

    // Use member's new_p_no as card_number if not provided
    const finalCardData = {
      ...cardData,
      card_number: cardData.card_number || cardData.new_p_no || `CARD-${Date.now()}`,
      gender: memberData?.gender || null
    }

    // Check if member already has a card and update it instead of creating new one
    console.log('Checking for existing card for member_id:', cardData.member_id)
    const { data: existingCard, error: memberCheckError } = await supabase
      .from('id_cards')
      .select('*')
      .eq('member_id', cardData.member_id)
      .limit(1)
      .maybeSingle()

    if (memberCheckError) {
      console.error('Error checking member card:', memberCheckError)
      return { data: null, error: memberCheckError }
    }

    // Also check if this card_number already exists for any member (data integrity check)
    console.log('Checking if card_number already exists:', finalCardData.card_number)
    const { data: existingCardByNumber, error: numberCheckError } = await supabase
      .from('id_cards')
      .select('*')
      .eq('card_number', finalCardData.card_number.trim())
      .limit(1)
      .maybeSingle()

    if (numberCheckError && numberCheckError.code !== 'PGRST116') {
      console.error('Error checking card number:', numberCheckError)
    }

    // If no exact match found, try a broader search to be sure
    if (!existingCardByNumber && !numberCheckError) {
      console.warn('No exact match found, searching for similar card numbers...')
      const { data: similarCards } = await supabase
        .from('id_cards')
        .select('card_number, member_id, full_name, status')
        .ilike('card_number', `%${finalCardData.card_number.trim()}%`)
        .limit(5)

      console.log('Similar cards found:', similarCards)
    }

    // If no exact match found, log a simple warning for troubleshooting
    if (!existingCardByNumber && !numberCheckError) {
      console.warn('No existing card found with number:', finalCardData.card_number.trim())
    }

    // Check if member already has an active/issued card
    if (existingCard && (existingCard.status === 'Issued' || existingCard.status === 'Active')) {
      const userError = {
        code: 'CARD_ALREADY_ISSUED',
        message: 'ID card for this member is already issued. Active card number: ' + existingCard.card_number,
        userMessage: 'ID card for this member is already issued. Active card number: ' + existingCard.card_number
      }
      console.error('Card already issued for member:', userError)
      return { data: null, error: userError }
    }

    // If card_number already exists for a different member, return error immediately
    // But allow if it's the same member (reissuance case)
    if (existingCardByNumber && existingCardByNumber.member_id !== cardData.member_id) {
      const userError = {
        code: 'DUPLICATE_CARD_NUMBER',
        message: 'Card number already exists for another member. Please use a different card number.',
        userMessage: 'Card number already exists for another member. Please use a different card number.'
      }
      console.error('Card number exists for different member:', userError)
      return { data: null, error: userError }
    }

    let result

    if (existingCard) {
      // Reissue existing card
      const { data, error } = await supabase
        .from('id_cards')
        .update({
          status: 'Issued',
          collected_by: cardData.collected_by || (finalCardData.full_name as string),
          collected_date: new Date().toISOString().split('T')[0],
          updated_at: new Date().toISOString()
        })
        .eq('id', (existingCard as any).id)
        .select()
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (error) {
        console.error('Error reissuing ID card:', error)
        return { data: null, error }
      }

      result = { data, error: null }

      // Create transaction record for reissuance
      if (data) {
        await this.createTransaction({
          id_card_id: (data as any).id,
          transaction_type: 'Issued',
          full_name: cardData.full_name as string,
          new_p_no: cardData.new_p_no as string,
          notes: cardData.notes || 'Card reissued',
          old_status: (existingCard as any).status,
          new_status: 'Issued'
        })
      }
    } else {
      // Create new card
      const { data, error } = await supabase
        .from('id_cards')
        .insert([{
          ...finalCardData,
          status: 'Issued',
          collected_by: cardData.collected_by || finalCardData.full_name
        }])
        .select()
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (error) {
        // Handle duplicate key constraint violation
        if (error.code === '23505' && error.message.includes('id_cards_card_number_key')) {
          console.log('Duplicate card number detected during insert:', {
            attemptedCardNumber: finalCardData.card_number,
            memberId: cardData.member_id,
            existingCard: existingCard
          })
          
          // Try multiple approaches to find conflicting card
          let conflictingCard = null;
          let fetchError = null;
          
          // Method 1: Try exact match first
          const result1 = await supabase
            .from('id_cards')
            .select('*')
            .eq('card_number', finalCardData.card_number.trim())
            .maybeSingle();
          
          if (result1.data && !result1.error) {
            conflictingCard = result1.data;
          } else if (result1.error && result1.error.code !== 'PGRST116') {
            fetchError = result1.error;
          }
          
          // Method 2: If exact match failed, try broader search
          if (!conflictingCard && !fetchError) {
            const result2 = await supabase
              .from('id_cards')
              .select('*')
              .ilike('card_number', finalCardData.card_number.trim())
              .limit(5);
            
            if (result2.data && result2.data.length > 0) {
              // Find the exact match from results
              conflictingCard = result2.data.find(card => 
                (card as any).card_number.trim().toLowerCase() === finalCardData.card_number.trim().toLowerCase()
              );
            } else if (result2.error) {
              fetchError = result2.error;
            }
          }
          
          // Method 3: Last resort - search by member if we have existingCard info
          if (!conflictingCard && !fetchError && existingCard) {
            conflictingCard = existingCard;
          }
          
          if (fetchError) {
            console.error('Error fetching conflicting card:', fetchError)
            const userError = {
              ...error,
              message: 'Card number already exists. Please use a different card number.',
              userMessage: 'Card number already exists. Please use a different card number.'
            }
            return { data: null, error: userError }
          }
          
          if (!conflictingCard) {
            // If we still can't find the conflicting card, try a different approach
            // Use UPSERT to handle the constraint gracefully
            console.log('Could not find conflicting card, trying UPSERT approach...')
            
            const { data: upsertResult, error: upsertError } = await supabase
              .from('id_cards')
              .upsert({
                ...finalCardData,
                status: 'Issued',
                collected_by: cardData.collected_by || finalCardData.full_name,
                updated_at: new Date().toISOString()
              }, {
                onConflict: 'card_number',
                ignoreDuplicates: false
              })
              .select()
              .maybeSingle()
            
            if (upsertError) {
              console.error('UPSERT also failed:', upsertError)
              const userError = {
                code: 'DUPLICATE_CARD_NUMBER',
                message: 'Card number already exists. Please use a different card number.',
                userMessage: 'Card number already exists. Please use a different card number.'
              }
              return { data: null, error: userError }
            }
            
            if (upsertResult) {
              // Check if this was an update (reissuance) or insert
              if (upsertResult.member_id === cardData.member_id) {
                console.log('UPSERT succeeded - this was a reissuance for same member')
                
                // Create transaction record for reissuance
                await this.createTransaction({
                  id_card_id: (upsertResult as any).id,
                  transaction_type: 'Issued',
                  full_name: cardData.full_name as string,
                  new_p_no: cardData.new_p_no as string,
                  notes: cardData.notes || 'Card reissued via UPSERT',
                  old_status: (upsertResult as any).status || 'Unknown',
                  new_status: 'Issued'
                })
              } else {
                console.log('UPSERT succeeded - this was for a different member, should not happen')
                const userError = {
                  code: 'DUPLICATE_CARD_NUMBER',
                  message: `Card number already exists for another member (${(upsertResult as any)?.full_name || 'Unknown'}). Please use a different card number.`,
                  userMessage: `Card number already exists for another member. Please use a different card number.`
                }
                return { data: null, error: userError }
              }
              
              return { data: upsertResult, error: null }
            }
          }
          
          // Check if this is a reissuance scenario (same member, same card number)
          if (conflictingCard && conflictingCard.member_id === cardData.member_id) {
            console.log('Reissuance detected for same member:', conflictingCard.member_id)
            
            // This is a reissuance - update existing card instead
            const { data: updatedCard, error: updateError } = await supabase
              .from('id_cards')
              .update({
                status: 'Issued',
                collected_by: cardData.collected_by || finalCardData.full_name,
                collected_date: new Date().toISOString().split('T')[0],
                updated_at: new Date().toISOString()
              })
              .eq('id', (conflictingCard as any).id)
              .select()
              .single()
            
            if (updateError) {
              console.error('Error reissuing card:', updateError)
              return { data: null, error: updateError }
            }
            
            // Create transaction record for reissuance
            if (updatedCard) {
              await this.createTransaction({
                id_card_id: (updatedCard as any).id,
                transaction_type: 'Issued',
                full_name: cardData.full_name as string,
                new_p_no: cardData.new_p_no as string,
                notes: cardData.notes || 'Card reissued',
                old_status: (conflictingCard as any).status,
                new_status: 'Issued'
              })
            }
            
            return { data: updatedCard, error: null }
          } else {
            // This is a genuine duplicate - different member
            const userError = {
              ...error,
              message: `Card number already exists for another member (${(conflictingCard as any)?.full_name || 'Unknown'}). Please use a different card number.`,
              userMessage: `Card number already exists for another member. Please use a different card number.`
            }
            console.error('Duplicate card number error:', userError)
            return { data: null, error: userError }
          }
        }
        
        console.error('Error issuing ID card:', error)
        return { data: null, error }
      }

      result = { data, error: null }

      // Create transaction record for new issuance
      if (data) {
        await this.createTransaction({
          id_card_id: (data as any).id,
          transaction_type: 'Issued',
          full_name: cardData.full_name as string,
          new_p_no: cardData.new_p_no as string,
          notes: cardData.notes,
          new_status: 'Issued'
        })
      }
    }

    return result
  }

  // Update ID card status
  static async updateCardStatus(id: string, statusData: UpdateIDCardStatus) {
    const { data, error } = await supabase
      .from('id_cards')
      .update({
        ...statusData,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Error updating ID card status:', error)
      return { data: null, error }
    }

    // Create transaction record
    if (data) {
      await this.createTransaction({
        id_card_id: id,
        transaction_type: statusData.status as 'Issued' | 'Collected' | 'Lost' | 'Damaged' | 'Replaced' | 'Renewed',
        full_name: (data as any).full_name as string,
        new_p_no: (data as any).new_p_no as string,
        notes: statusData.notes || statusData.collection_reason,
        old_status: (data as any).status,
        new_status: statusData.status
      })
    }

    return { data, error: null }
  }

  // Replace ID card
  static async replaceCard(id: string, newCardData: CreateIDCard, replacementReason: string) {
    // Mark old card as replaced
    const { error: updateError } = await supabase
      .from('id_cards')
      .update({
        status: 'Replaced',
        replacement_reason: replacementReason,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)

    if (updateError) {
      console.error('Error marking old card as replaced:', updateError)
      return { data: null, error: updateError }
    }

    // Issue new card
    const { data, error } = await supabase
      .from('id_cards')
      .insert([{
        ...newCardData,
        status: 'Issued'
      }])
      .select()
      .single()

    if (error) {
      console.error('Error issuing replacement card:', error)
      return { data: null, error }
    }

    // Create transaction records
    if (data) {
      // Mark old card transaction
      await this.createTransaction({
        id_card_id: id,
        transaction_type: 'Replaced',
        full_name: newCardData.full_name,
        new_p_no: newCardData.new_p_no,
        notes: replacementReason,
        old_status: 'Active',
        new_status: 'Replaced'
      })

      // Create new card transaction
      await this.createTransaction({
        id_card_id: (data as any).id,
        transaction_type: 'Issued',
        full_name: newCardData.full_name as string,
        new_p_no: newCardData.new_p_no as string,
        notes: `Replacement for card ${id}`,
        new_status: 'Issued'
      })
    }

    return { data, error: null }
  }

  // Delete ID card
  static async deleteCard(id: string) {
    const { error } = await supabase
      .from('id_cards')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Error deleting ID card:', error)
      return { error }
    }

    return { error: null }
  }

  // Get transaction history for a card
  static async getTransactionHistory(cardId: string) {
    const { data, error } = await supabase
      .from('id_card_transactions')
      .select('*')
      .eq('id_card_id', cardId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching transaction history:', error)
      return { data: [], error }
    }

    return { data: data || [], error: null }
  }

  // Create transaction record
  static async createTransaction(transactionData: CreateTransaction) {
    const { data, error } = await supabase
      .from('id_card_transactions')
      .insert([transactionData as any])
      .select()
      .single()

    if (error) {
      console.error('Error creating transaction:', error)
      return { data: null, error }
    }

    return { data, error: null }
  }

  // Get ID card statistics
  static async getCardStats(): Promise<{ data: IDCardStats | null; error: any }> {
    const { data, error } = await supabase
      .from('id_cards')
      .select('status')

    if (error) {
      console.error('Error fetching card stats:', error)
      return { data: null, error }
    }

    if (!data || data.length === 0) {
      return { 
        data: {
          total_cards: 0,
          issued_cards: 0,
          active_cards: 0,
          collected_cards: 0,
          lost_cards: 0,
          damaged_cards: 0,
          expired_cards: 0,
          replaced_cards: 0
        }, 
        error: null 
      }
    }

    const stats: IDCardStats = {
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

  // Generate unique card number
  static generateCardNumber(): string {
    const timestamp = Date.now().toString()
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0')
    return `ID-${timestamp}-${random}`
  }

  // Validate card number format
  static validateCardNumber(cardNumber: string): boolean {
    const cardNumberRegex = /^ID-\d{13}-\d{3}$/
    return cardNumberRegex.test(cardNumber)
  }

  // Search cards by member details
  static async searchCardsByMember(memberId: string) {
    const { data, error } = await supabase
      .from('id_cards')
      .select('*')
      .eq('member_id', memberId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error searching cards by member:', error)
      return { data: [], error }
    }

    return { data: data || [], error: null }
  }
}
