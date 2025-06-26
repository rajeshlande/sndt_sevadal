import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase } from '@/lib/supabase'
import { formatDateIST } from '@/utils/dateUtils'
import type { Event } from '@/types/event'

interface DatabaseAttendanceRecord {
  event_id: string
  event_name: string
  full_name: string
  gender: string
  status: 'Present' | 'Present on Vardi' | 'Absent'
  event_date: string
  attendance_time: string | null
}

interface DatabaseAttendance {
  id: string
  member_id: string
  event_id: string
  attendance_status: 'Present on Vardi' | 'Present' | 'Absent'
  attendance_time: string | null
  attendance_date: string
  marked_by: string
  updated_by: string
  updated_at: string | null
  remarks: string | null
}

export interface AttendanceRecord {
  event_id: string
  event_name: string
  full_name: string
  gender: string
  status: 'Present' | 'Present on Vardi' | 'Absent'
  event_date: string
  attendance_time: string | null
}

export interface AttendanceWithMember {
  member_id: string
  full_name: string
  gender: string
  designation?: string
  group_local?: string
  attendance_status: 'Present on Vardi' | 'Present' | 'Absent'
  attendance_time: string | null
  attendance_date: string
  event_status: 'Present on Vardi' | 'Present' | 'Absent'
  id?: string
  is_modified?: boolean
  marked_by?: string
  updated_by?: string
  event_id?: string
  remarks?: string | null
}

export interface CreateAttendance {
  member_id: string
  event_id: string
  attendance_status: 'Present' | 'Present on Vardi' | 'Absent'
  attendance_time?: string
  attendance_date: string
  marked_by: string
  updated_by: string
  remarks?: string
}

interface SevadalMember {
  id: string
  full_name: string
  gender: string
  status: string
  unit_id: string | null
  designation?: string
  group_local?: string
}

export interface AttendanceResponse {
  success: boolean
  data?: AttendanceWithMember[]
  message?: string
  error?: Error
  newRecords?: number
  existingRecords?: number
  totalRecords?: number
  invalidRecords?: any[]
}

export const useAttendanceStore = defineStore('attendance', () => {
  const records = ref<AttendanceRecord[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const dateFilter = ref<string | null>(null)
  const statusFilter = ref<string | null>(null)
  const genderFilter = ref<string | null>(null)
  const selectedEvent = ref<Event | null>(null)
  const attendances = ref<AttendanceWithMember[]>([])
  const editedItems = ref<Set<string>>(new Set())

  const setSelectedEvent = (event: Event | null) => {
    selectedEvent.value = event
  }

  const setAttendances = (data: AttendanceWithMember[]) => {
    attendances.value = data
  }

  // Fetch attendance records
  const fetchAttendanceRecords = async () => {
    loading.value = true
    error.value = null
    try {
      let query = supabase
        .from('sevadal_attendance_view')
        .select('*')
        .order('event_date', { ascending: false })

      // Apply filters if they exist
      if (dateFilter.value) {
        query = query.eq('event_date', dateFilter.value)
      }
      if (statusFilter.value) {
        query = query.eq('status', statusFilter.value)
      }
      if (genderFilter.value) {
        query = query.eq('gender', genderFilter.value)
      }

      const { data, error: fetchError } = await query
      
      if (fetchError) throw fetchError

      if (data) {
        const typedData = data as unknown as DatabaseAttendanceRecord[]
        records.value = typedData.map(record => ({
          ...record,
          event_date: record.event_date ? formatDateIST(record.event_date) : '',
          attendance_time: record.attendance_time && record.attendance_time.includes('T') 
            ? formatDateIST(record.attendance_time)
            : record.attendance_time
        }))
      }
    } catch (err) {
      console.error('Error fetching attendance records:', err)
      error.value = err instanceof Error ? err.message : 'Failed to fetch attendance records'
    } finally {
      loading.value = false
    }
  }

  // Fetch all members and their attendance for the selected event
  const fetchAttendances = async (): Promise<AttendanceResponse> => {
    if (!selectedEvent.value?.event_id) {
      console.error('No event selected or event_id is missing')
      return {
        success: false,
        message: 'Please select an event first',
        error: new Error('No event selected')
      }
    }

    loading.value = true
    error.value = null
    try {
      console.log('Fetching attendances with gender filter:', genderFilter.value)
      
      // First, fetch all active members
      let query = supabase
        .from('sevadal_members')
        .select('id, full_name, gender, status, designation, group_local')
        //.eq('status', 'Active')

      // Apply gender filter if it exists
      if (genderFilter.value) {
        console.log('Applying gender filter:', genderFilter.value)
        query = query.eq('gender', genderFilter.value)
      }

      const { data: members, error: membersError } = await query

      if (membersError) {
        console.error('Error fetching members:', membersError)
        throw membersError
      }

      console.log('Fetched members:', members)

      // Then, fetch existing attendance records for the event
      const { data: attendanceRecords, error: attendanceError } = await supabase
        .from('sevadal_attendance')
        .select('*')
        .eq('event_id', selectedEvent.value.event_id)

      if (attendanceError) {
        console.error('Error fetching attendance records:', attendanceError)
        throw attendanceError
      }

      console.log('Fetched attendance records:', attendanceRecords)

      // Map members to attendance records
      const mappedAttendances = (members as SevadalMember[]).map(member => {
        const existingRecord = (attendanceRecords as unknown as DatabaseAttendance[]).find(
          record => record.member_id === member.id
        )

        if (!selectedEvent.value) {
          throw new Error('No event selected')
        }

        return {
          member_id: member.id,
          full_name: member.full_name,
          gender: member.gender,
          designation: member.designation || '',
          group_local: member.group_local || '',
          attendance_status: existingRecord?.attendance_status || 'Absent',
          attendance_time: existingRecord?.attendance_time || null,
          attendance_date: selectedEvent.value.event_date,
          event_status: existingRecord?.attendance_status || 'Absent',
          id: existingRecord?.id,
          is_modified: false,
          marked_by: existingRecord?.marked_by,
          updated_by: existingRecord?.updated_by,
          event_id: selectedEvent.value.event_id,
          remarks: existingRecord?.remarks || null
        }
      })

      // Update the store's state
      attendances.value = mappedAttendances
      console.log('Mapped attendances:', mappedAttendances)

      return {
        success: true,
        data: mappedAttendances
      }
    } catch (err) {
      console.error('Error fetching attendances:', err)
      error.value = err instanceof Error ? err.message : 'Failed to fetch attendances'
      attendances.value = []
      return {
        success: false,
        message: error.value,
        error: err instanceof Error ? err : new Error('Failed to fetch attendances')
      }
    } finally {
      loading.value = false
    }
  }

  // Save attendance records
  const saveAttendance = async (updates: AttendanceWithMember[]) => {
    loading.value = true
    error.value = null
    try {
      if (!selectedEvent.value) {
        return {
          success: false,
          message: 'No event selected',
          error: new Error('No event selected')
        }
      }

      const event = selectedEvent.value
      const now = new Date().toISOString()
      
      // Debug logging
      console.log('Updates to save:', updates)

      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        return {
          success: false,
          message: 'User not authenticated',
          error: new Error('User not authenticated')
        }
      }

      // Validate all required fields
      const validRecords = updates.filter(r => 
        r.member_id && 
        r.attendance_status && 
        r.attendance_date && 
        event.event_id &&
        (r.attendance_status === 'Absent' || r.attendance_time)
      )
      
      if (validRecords.length !== updates.length) {
        const invalidRecords = updates.filter(r => 
          !r.member_id || 
          !r.attendance_status || 
          !r.attendance_date || 
          !event.event_id ||
          (r.attendance_status !== 'Absent' && !r.attendance_time)
        )
        console.error('Invalid records found:', invalidRecords)
        return {
          success: false,
          message: `Invalid attendance records: missing required fields for ${updates.length - validRecords.length} records`,
          invalidRecords
        }
      }

      // Split records into new and existing
      const newRecords = validRecords.filter(r => !r.id)
      const existingRecords = validRecords.filter(r => r.id)

      console.log('New records:', newRecords)
      console.log('Existing records:', existingRecords)

      let hasError = false
      let errorMessage = ''

      // Handle new records
      if (newRecords.length > 0) {
        const recordsToInsert = newRecords.map(record => ({
          member_id: record.member_id,
          event_id: event.event_id,
          attendance_status: record.attendance_status,
          attendance_time: record.attendance_status === 'Absent' ? null : record.attendance_time,
          attendance_date: event.event_date,
          remarks: record.remarks || null,
          created_at: now,
          marked_by: user.id,
          updated_by: user.id
        }))

        const { error: insertError } = await supabase
          .from('sevadal_attendance')
          .insert(recordsToInsert)

        if (insertError) {
          console.error('Error inserting records:', insertError)
          hasError = true
          errorMessage = 'Failed to create attendance records'
        }
      }

      // Handle existing records
      if (existingRecords.length > 0 && !hasError) {
        const recordsToUpdate = existingRecords.map(record => ({
          id: record.id,
          member_id: record.member_id,
          event_id: event.event_id,
          attendance_status: record.attendance_status,
          attendance_time: record.attendance_status === 'Absent' ? null : record.attendance_time,
          attendance_date: event.event_date,
          updated_at: now,
          updated_by: user.id,
          remarks: record.remarks || null
        }))

        const { error: updateError } = await supabase
          .from('sevadal_attendance')
          .upsert(recordsToUpdate)
          
        if (updateError) {
          console.error('Error updating records:', updateError)
          hasError = true
          errorMessage = 'Failed to update attendance records'
        }
      }
      
      if (hasError) {
        return {
          success: false,
          message: errorMessage
        }
      }
      
      // Refresh the attendance list
      await fetchAttendances()
      
      return {
        success: true,
        message: 'Attendance records saved successfully',
        newRecords: newRecords.length,
        existingRecords: existingRecords.length,
        totalRecords: validRecords.length
      }
    } catch (err) {
      console.error('Error saving attendance:', err)
      error.value = err instanceof Error ? err.message : 'Failed to save attendance'
      return {
        success: false,
        message: error.value,
        error: err
      }
    } finally {
      loading.value = false
    }
  }

  // Get unique dates for filter
  const uniqueDates = computed(() => {
    const dates = new Set(records.value.map(record => record.event_date))
    return Array.from(dates).sort().reverse()
  })

  // Get unique statuses for filter
  const uniqueStatuses = computed(() => {
    const statuses = new Set(records.value.map(record => record.status))
    return Array.from(statuses)
  })

  // Get unique genders for filter
  const uniqueGenders = computed(() => {
    const genders = new Set(records.value.map(record => record.gender))
    return Array.from(genders)
  })

  // Export to CSV
  const exportToCSV = () => {
    const headers = ['Event Name', 'Member Name', 'Gender', 'Status', 'Event Date', 'Attendance Time']
    const csvContent = [
      headers.join(','),
      ...records.value.map(record => [
        record.event_name,
        record.full_name,
        record.gender,
        record.status,
        record.event_date,
        record.attendance_time || ''
      ].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `attendance_report_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return {
    records,
    loading,
    error,
    dateFilter,
    statusFilter,
    genderFilter,
    selectedEvent,
    attendances,
    editedItems,
    setSelectedEvent,
    setAttendances,
    fetchAttendanceRecords,
    fetchAttendances,
    saveAttendance,
    exportToCSV
  }
})