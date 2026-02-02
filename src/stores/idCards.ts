import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { IDCardService } from '@/services/idCardService'
import type { 
  IDCard, 
  IDCardTransaction, 
  IDCardStats,
  CreateIDCard,
  UpdateIDCardStatus 
} from '@/types/idCard'

export const useIDCardsStore = defineStore('idCards', () => {
  // State
  const cards = ref<IDCard[]>([])
  const currentCard = ref<IDCard | null>(null)
  const transactions = ref<IDCardTransaction[]>([])
  const stats = ref<IDCardStats | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  // Pagination state
  const currentPage = ref(1)
  const itemsPerPage = ref(10)
  const totalItems = ref(0)
  const searchQuery = ref('')
  const statusFilter = ref('')

  // Computed properties
  const totalPages = computed(() => Math.ceil(totalItems.value / itemsPerPage.value))
  const hasNextPage = computed(() => currentPage.value < totalPages.value)
  const hasPreviousPage = computed(() => currentPage.value > 1)

  // Get ID cards
  const fetchCards = async () => {
    loading.value = true
    error.value = null

    try {
      const filters: any = {}
      if (searchQuery.value) filters.search = searchQuery.value
      if (statusFilter.value) filters.status = statusFilter.value

      const { data } = await IDCardService.getIDCards(filters)

      if (data) {
        cards.value = data as unknown as IDCard[]
        totalItems.value = data.length
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to fetch ID cards'
      console.error('Error in fetchCards:', err)
    } finally {
      loading.value = false
    }
  }

  // Search cards
  const searchCards = async (query: string) => {
    searchQuery.value = query
    currentPage.value = 1 // Reset to first page when searching
    await fetchCards()
  }

  // Filter by status
  const filterByStatus = async (status: string) => {
    statusFilter.value = status
    currentPage.value = 1 // Reset to first page when filtering
    await fetchCards()
  }

  // Clear filters
  const clearFilters = async () => {
    searchQuery.value = ''
    statusFilter.value = ''
    currentPage.value = 1
    await fetchCards()
  }

  // Get single card
  const fetchCard = async (id: string) => {
    loading.value = true
    error.value = null

    try {
      const { data } = await IDCardService.getIDCard(id)
      currentCard.value = data as any
      return data
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to fetch ID card'
      console.error('Error in fetchCard:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  // Issue new card
  const issueCard = async (cardData: CreateIDCard) => {
    loading.value = true
    error.value = null

    try {
      const { data } = await IDCardService.issueCard(cardData)
      
      if (data) {
        // Add to cards list
        cards.value.unshift(data as any)
        
        // Refresh stats
        await fetchStats()
        
        return { success: true, data }
      } else {
        return { success: false, error: 'Failed to issue card' }
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to issue card'
      error.value = errorMessage
      return { success: false, error: errorMessage }
    } finally {
      loading.value = false
    }
  }

  // Collect card
  const collectCard = async (cardId: string, collectionData: { collected_by: string; collection_reason?: string; notes?: string }) => {
    loading.value = true
    error.value = null

    try {
      const { data } = await IDCardService.updateCardStatus(cardId, {
        status: 'Collected',
        collected_by: collectionData.collected_by,
        collection_reason: collectionData.collection_reason,
        notes: collectionData.notes
      })
      
      if (data) {
        // Update card in list
        const index = cards.value.findIndex(card => card.id === cardId)
        if (index !== -1) {
          cards.value[index] = data as any
        }
        
        // Update current card if it's the same
        if (currentCard.value?.id === cardId) {
          currentCard.value = data as any
        }
        
        // Refresh stats
        await fetchStats()
        
        return { success: true, data }
      } else {
        return { success: false, error: 'Failed to collect card' }
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to collect card'
      error.value = errorMessage
      return { success: false, error: errorMessage }
    } finally {
      loading.value = false
    }
  }
  const updateCardStatus = async (id: string, statusData: UpdateIDCardStatus) => {
    loading.value = true
    error.value = null

    try {
      const { data } = await IDCardService.updateCardStatus(id, statusData)
      
      if (data) {
        // Update card in list
        const index = cards.value.findIndex(card => card.id === id)
        if (index !== -1) {
          cards.value[index] = data as any
        }
        
        // Update current card if it's the same
        if (currentCard.value?.id === id) {
          currentCard.value = data as any
        }
        
        // Refresh stats
        await fetchStats()
        
        return { success: true, data }
      } else {
        return { success: false, error: 'Failed to update card status' }
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update card status'
      error.value = errorMessage
      return { success: false, error: errorMessage }
    } finally {
      loading.value = false
    }
  }

  // Replace card
  const replaceCard = async (oldCardId: string, replacementData: {
    new_card_number: string
    replacement_reason: string
    notes?: string
    issued_by?: string
  }) => {
    loading.value = true
    error.value = null

    try {
      const { data } = await IDCardService.replaceCard(oldCardId, replacementData)
      
      if (data) {
        // Remove old card from list
        const oldIndex = cards.value.findIndex(card => card.id === oldCardId)
        if (oldIndex !== -1) {
          cards.value[oldIndex].status = 'Replaced'
        }
        
        // Add new card to list
        cards.value.unshift(data as any)
        
        // Refresh stats
        await fetchStats()
        
        return { success: true, data }
      } else {
        return { success: false, error: 'Failed to replace card' }
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to replace card'
      error.value = errorMessage
      return { success: false, error: errorMessage }
    } finally {
      loading.value = false
    }
  }

  // Delete card
  const deleteCard = async (id: string) => {
    loading.value = true
    error.value = null

    try {
      const { error } = await IDCardService.deleteCard(id)
      
      if (!error) {
        // Remove from cards list
        cards.value = cards.value.filter(card => card.id !== id)
        
        // Clear current card if it's the same
        if (currentCard.value?.id === id) {
          currentCard.value = null
        }
        
        // Refresh stats
        await fetchStats()
        
        return { success: true }
      } else {
        return { success: false, error: 'Failed to delete card' }
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete card'
      error.value = errorMessage
      return { success: false, error: errorMessage }
    } finally {
      loading.value = false
    }
  }

  // Get transaction history
  const fetchTransactions = async (cardId: string) => {
    loading.value = true
    error.value = null

    try {
      const { data } = await IDCardService.getCardTransactions(cardId)
      transactions.value = (data as any[]) || []
      return data
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to fetch transactions'
      console.error('Error in fetchTransactions:', err)
      return []
    } finally {
      loading.value = false
    }
  }

  // Get statistics
  const fetchStats = async () => {
    loading.value = true
    error.value = null

    try {
      const { data } = await IDCardService.getIDCardStats()
      stats.value = data
      return data
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to fetch statistics'
      console.error('Error in fetchStats:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  // Find card by number (using getIDCards with filter)
  const findCardByNumber = async (cardNumber: string) => {
    loading.value = true
    error.value = null

    try {
      const { data } = await IDCardService.getIDCards({ search: cardNumber })
      const card = (data as any[])?.find(c => c.card_number === cardNumber)
      return card || null
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to find card'
      console.error('Error in findCardByNumber:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  // Find card by QR code (using getIDCards with filter)
  const findCardByQRCode = async (qrCode: string) => {
    loading.value = true
    error.value = null

    try {
      const { data } = await IDCardService.getIDCards({ search: qrCode })
      const card = (data as any[])?.find(c => c.qr_code === qrCode)
      return card || null
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to find card'
      console.error('Error in findCardByQRCode:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  // Change page
  const changePage = async (page: number) => {
    if (page >= 1 && page <= totalPages.value) {
      currentPage.value = page
      await fetchCards()
    }
  }

  // Next page
  const nextPage = async () => {
    if (hasNextPage.value) {
      currentPage.value += 1
      await fetchCards()
    }
  }

  // Previous page
  const previousPage = async () => {
    if (hasPreviousPage.value) {
      currentPage.value -= 1
      await fetchCards()
    }
  }

  // Set items per page
  const setItemsPerPage = async (items: number) => {
    itemsPerPage.value = items
    currentPage.value = 1
    await fetchCards()
  }

  // Clear error
  const clearError = () => {
    error.value = null
  }

  // Reset state
  const resetState = () => {
    cards.value = []
    currentCard.value = null
    transactions.value = []
    stats.value = null
    loading.value = false
    error.value = null
    currentPage.value = 1
    searchQuery.value = ''
    statusFilter.value = ''
  }

  return {
    // State
    cards,
    currentCard,
    transactions,
    stats,
    loading,
    error,
    currentPage,
    itemsPerPage,
    totalItems,
    searchQuery,
    statusFilter,

    // Computed
    totalPages,
    hasNextPage,
    hasPreviousPage,

    // Actions
    fetchCards,
    searchCards,
    filterByStatus,
    clearFilters,
    fetchCard,
    issueCard,
    collectCard,
    updateCardStatus,
    replaceCard,
    deleteCard,
    fetchTransactions,
    fetchStats,
    findCardByNumber,
    findCardByQRCode,
    changePage,
    nextPage,
    previousPage,
    setItemsPerPage,
    clearError,
    resetState
  }
})
