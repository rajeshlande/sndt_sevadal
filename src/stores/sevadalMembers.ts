import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase } from '@/lib/supabase'
import type { Member } from '@/types/sevadalMember'

export const useSevadalMembersStore = defineStore('sevadalMembers', () => {
  const members = ref<Member[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const selectedMember = ref<Member | null>(null)
  const showEditDialog = ref(false)

  // Initialize store
  const initialize = () => {
    members.value = []
    loading.value = false
    error.value = null
    selectedMember.value = null
    showEditDialog.value = false
  }

  // Initialize on creation
  initialize()

  const filteredMembers = computed(() => {
    return members.value.filter(member => member.status !== 'Deleted')
  })

  // Fetch all members
  const fetchMembers = async () => {
    try {
      loading.value = true
      console.log('Fetching members from Supabase...')
      
      // Test if Supabase client is initialized
      if (!supabase) {
        console.error('Supabase client not initialized')
        error.value = 'Supabase client not initialized'
        return
      }

      const { data, error: fetchError } = await supabase
        .from('sevadal_members')
        .select('*')
        .order('created_at', { ascending: false })

      if (fetchError) {
        console.error('Error fetching members:', fetchError)
        error.value = fetchError.message
        return
      }

      console.log('Received data from Supabase:', data)
      
      if (data && Array.isArray(data)) {
        members.value = data as Member[]
        console.log('Members loaded successfully:', members.value.length, 'members found')
      } else {
        members.value = []
        console.log('No data received from Supabase')
      }
      error.value = null
    } catch (err) {
      console.error('Error fetching members:', err)
      error.value = err instanceof Error ? err.message : 'An unexpected error occurred'
    } finally {
      loading.value = false
    }
  }

  // Create new member
  const createMember = async (memberData: Partial<Member>) => {
    try {
      loading.value = true
      const { error: createError } = await supabase
        .from('sevadal_members')
        .insert([memberData])

      if (createError) throw createError
      await fetchMembers() // Refresh list
    } catch (err) {
      console.error('Error creating member:', err)
      error.value = err instanceof Error ? err.message : 'An unexpected error occurred'
    } finally {
      loading.value = false
    }
  }

  // Update member
  const updateMember = async (id: string, memberData: Partial<Member>) => {
    try {
      loading.value = true
      const { error: updateError } = await supabase
        .from('sevadal_members')
        .update(memberData)
        .eq('id', id)

      if (updateError) throw updateError
      await fetchMembers() // Refresh list
    } catch (err) {
      console.error('Error updating member:', err)
      error.value = err instanceof Error ? err.message : 'An unexpected error occurred'
    } finally {
      loading.value = false
    }
  }

  // Delete member (soft delete)
  const deleteMember = async (id: string) => {
    try {
      loading.value = true
      const { error: deleteError } = await supabase
        .from('sevadal_members')
        .update({ status: 'Deleted', date_of_deletion: new Date() })
        .eq('id', id)

      if (deleteError) throw deleteError
      await fetchMembers() // Refresh list
    } catch (err) {
      console.error('Error deleting member:', err)
      error.value = err instanceof Error ? err.message : 'An unexpected error occurred'
    } finally {
      loading.value = false
    }
  }

  // Reset error
  const resetError = () => {
    error.value = null
  }

  return {
    members,
    loading,
    error,
    selectedMember,
    showEditDialog,
    filteredMembers,
    fetchMembers,
    createMember,
    updateMember,
    deleteMember,
    resetError
  }
})
