import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase } from '@/lib/supabase'
import type { Member } from '@/types/sevadalMember'

interface FetchMembersOptions {
  search?: string
  statusFilter?: string[]
  genderFilter?: string
  page?: number
  itemsPerPage?: number
}

interface PaginatedMembersResult {
  members: Member[]
  total: number
  page: number
  itemsPerPage: number
}

export const useSevadalMembersStore = defineStore('sevadalMembers', () => {
  const members = ref<Member[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const selectedMember = ref<Member | null>(null)
  const showEditDialog = ref(false)
  const totalMembers = ref(0)
  const currentPage = ref(1)
  const currentItemsPerPage = ref(10)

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

  // Type guard to ensure data matches Member interface
  const isValidMember = (data: unknown): data is Member => {
    if (!data || typeof data !== 'object') return false
    const member = data as Member
    return (
      typeof member.id === 'string' &&
      typeof member.full_name === 'string' &&
      typeof member.created_at === 'string' &&
      typeof member.updated_at === 'string' &&
      typeof member.status === 'string' &&
      (member.status === 'Active' || member.status === 'Inactive' || member.status === 'Deleted')
    )
  }

  // Transform raw data to Member type
  const transformToMember = (data: Record<string, unknown>): Member | null => {
    try {
      if (!data.id || !data.full_name || !data.created_at || !data.updated_at || !data.status) {
        return null
      }

      return {
        id: String(data.id),
        full_name: String(data.full_name),
        created_at: String(data.created_at),
        updated_at: String(data.updated_at),
        status: String(data.status) as 'Active' | 'Inactive' | 'Deleted',
        new_p_no: data.new_p_no as string | undefined,
        father_name: data.father_name as string | undefined,
        date_of_birth: data.date_of_birth as string | undefined,
        date_of_admission: data.date_of_admission as string | undefined,
        qualification: data.qualification as string | undefined,
        occupation: data.occupation as string | undefined,
        address: data.address as string | undefined,
        blood_group: data.blood_group as string | undefined,
        date_of_belt_badges: data.date_of_belt_badges as string | undefined,
        remarks: data.remarks as string | undefined,
        date_of_enrollment: data.date_of_enrollment as string | undefined,
        gender: data.gender as string | undefined,
        email: data.email as string | undefined,
        designation: data.designation as string | undefined,
        contact_no: data.contact_no as string | undefined,
        group_local: data.group_local as 'Group A' | 'Group B' | undefined,
        qr_code: data.qr_code as string | undefined
      }
    } catch {
      return null
    }
  }

  // Fetch all members (kept for backward compatibility)
  const fetchMembers = async () => {
    try {
      loading.value = true
      error.value = null

      const { data, error: fetchError } = await supabase
        .from('sevadal_members')
        .select('*')
        .order('created_at', { ascending: false })

      if (fetchError) throw fetchError

      // Transform and validate the data
      const validMembers = Array.isArray(data)
        ? data
            .map(transformToMember)
            .filter((member): member is Member => member !== null)
        : []

      members.value = validMembers
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'An error occurred'
      console.error('Error fetching members:', err)
    } finally {
      loading.value = false
    }
  }

  // Fetch members with server-side pagination and filtering
  const fetchMembersPaginated = async (options: FetchMembersOptions = {}): Promise<PaginatedMembersResult> => {
    try {
      loading.value = true
      error.value = null

      const {
        search = '',
        statusFilter = ['Active', 'Inactive', 'Deleted'],
        genderFilter = '',
        page = 1,
        itemsPerPage = 10
      } = options

      // Calculate offset for pagination
      const from = (page - 1) * itemsPerPage
      const to = from + itemsPerPage - 1

      // Build the query
      let query = supabase
        .from('sevadal_members')
        .select('*', { count: 'exact' })

      // Apply status filter
      if (statusFilter.length > 0 && statusFilter.length < 3) {
        query = query.in('status', statusFilter)
      }

      // Apply gender filter
      if (genderFilter) {
        query = query.eq('gender', genderFilter)
      }

      // Apply search filter (search across multiple fields)
      if (search) {
        query = query.or(
          `full_name.ilike.%${search}%,new_p_no.ilike.%${search}%,contact_no.ilike.%${search}%,father_name.ilike.%${search}%,email.ilike.%${search}%`
        )
      }

      // Apply ordering
      query = query.order('created_at', { ascending: false })

      // Apply pagination
      query = query.range(from, to)

      const { data, error: fetchError, count } = await query

      if (fetchError) throw fetchError

      // Transform and validate the data
      const validMembers = Array.isArray(data)
        ? data
            .map(transformToMember)
            .filter((member): member is Member => member !== null)
        : []

      members.value = validMembers
      totalMembers.value = count || 0
      currentPage.value = page
      currentItemsPerPage.value = itemsPerPage

      return {
        members: validMembers,
        total: count || 0,
        page,
        itemsPerPage
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'An error occurred'
      console.error('Error fetching paginated members:', err)
      throw err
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
        .update({ status: 'Deleted', date_of_deletion: new Date().toISOString().split('T')[0] })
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

  // Update member QR code
  const updateMemberQRCode = async (id: string, qrCode: string) => {
    try {
      loading.value = true
      const { error: updateError } = await supabase
        .from('sevadal_members')
        .update({ qr_code: qrCode })
        .eq('id', id)

      if (updateError) throw updateError
      
      // Update local member data
      const memberIndex = members.value.findIndex(m => m.id === id)
      if (memberIndex !== -1) {
        members.value[memberIndex].qr_code = qrCode
      }
      
      return { success: true, message: 'QR code updated successfully' }
    } catch (err) {
      console.error('Error updating member QR code:', err)
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred'
      error.value = errorMessage
      return { success: false, message: errorMessage }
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
    totalMembers,
    currentPage,
    currentItemsPerPage,
    fetchMembers,
    fetchMembersPaginated,
    createMember,
    updateMember,
    updateMemberQRCode,
    deleteMember,
    resetError
  }
})
