import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase } from '@/lib/supabase'
import type { Event } from '@/types/event'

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
  unit_id?: string
  unit_name?: string
  unit_number?: number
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
  check_in_method?: 'manual' | 'qr_scan'
  qr_scanned_at?: string | null
}

// Enhanced attendance response with unit statistics
export interface AttendanceWithUnitsResponse {
  event: {
    event_id: string
    event_name: string
    event_date: string
    location: string
    category: string
  }
  summary: {
    total_members: number
    present_count: number
    absent_count: number
    male_present: number
    female_present: number
    attendance_rate: number
  }
  unit_statistics: Array<{
    unit_id: string
    unit_number: number
    unit_name: string
    total_members: number
    present_members: number
    male_present: number
    female_present: number
    attendance_rate: number
  }>
  member_attendance: Array<{
    id: string
    member_id: string
    full_name: string
    gender: string
    unit_id: string
    unit_number: number
    unit_name: string
    attendance_status: string
    attendance_time: string | null
    remarks: string | null
  }>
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
  check_in_method?: 'manual' | 'qr_scan'
  qr_scanned_at?: string
}

// Advanced attendance report interfaces
export interface AttendanceReportSummary {
  total_events: number
  total_members: number
  date_range: {
    start: string
    end: string
  }
}

export interface AttendanceReportEvent {
  event_id: string
  event_name: string
  event_date: string
  location: string
  total_attendance: number
  present_count: number
  absent_count: number
}

export interface AttendanceReportMember {
  member_id: string
  full_name: string
  gender: string
  designation?: string
  group_local?: string
  date_of_admission?: string
  date_of_belt_badges?: string
  date_of_enrollment?: string
  present_count: number
  present_on_vardi_count: number
  absent_count: number
  total_events: number
  attendance_percentage: number
  attendance_details: {
    event_id: string
    event_name: string
    event_date: string
    attendance_status: string
    attendance_time: string | null
    remarks: string | null
  }[]
}

export interface AttendanceReportResponse {
  success: boolean
  data?: {
    summary: AttendanceReportSummary
    events: AttendanceReportEvent[]
    member_stats: AttendanceReportMember[]
    pagination: {
      limit: number
      offset: number
      total_members: number
    }
  }
  message?: string
  error?: Error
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

  // Fetch attendance records using RPC function
  const fetchAttendanceRecords = async () => {
    loading.value = true
    error.value = null
    try {
      // Use RPC function instead of direct query with frontend date formatting
      const { data, error: fetchError } = await supabase.rpc('list_attendance_records', {
        p_date_filter: dateFilter.value || null,
        p_status_filter: statusFilter.value || null,
        p_gender_filter: genderFilter.value || null,
        p_sort_column: 'event_date',
        p_limit: 1000,
        p_offset: 0
      })
      
      if (fetchError) throw fetchError

      if (data) {
        // Data is already formatted by SQL, no need for frontend formatting
        records.value = data as AttendanceRecord[]
      }
    } catch (err) {
      console.error('Error fetching attendance records:', err)
      error.value = err instanceof Error ? err.message : 'Failed to fetch attendance records'
    } finally {
      loading.value = false
    }
  }

  // Fetch all members and their attendance for selected event
  // OPTIMIZED: Uses RPC function get_event_attendance_with_units with SQL LEFT JOIN and unit information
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
      
      // Use simple RPC function for basic attendance data
      const { data, error: rpcError } = await supabase.rpc('get_event_attendance_simple', {
        p_event_id: selectedEvent.value.event_id,
        p_gender: genderFilter.value || null
      })

      if (rpcError) {
        console.error('Error calling RPC function:', rpcError)
        throw rpcError
      }

      console.log('Fetched attendances via enhanced RPC with units:', data)

      if (!selectedEvent.value) {
        throw new Error('No event selected')
      }

      // The function now returns a direct table result, not JSON
      const mappedAttendances: AttendanceWithMember[] = (data as any[] || []).map((record: any) => ({
        member_id: record.member_id,
        full_name: record.full_name,
        gender: record.gender,
        designation: record.designation || '',
        group_local: record.group_local || '',
        unit_id: record.unit_id || '',
        unit_name: record.unit_name || '',
        unit_number: record.unit_number || 0,
        attendance_status: record.status as 'Present on Vardi' | 'Present' | 'Absent',
        attendance_time: record.attendance_time ? record.attendance_time.toString() : null,
        attendance_date: selectedEvent.value!.event_date,
        event_status: record.status as 'Present on Vardi' | 'Present' | 'Absent',
        id: record.id,
        is_modified: false,
        marked_by: record.marked_by,
        updated_by: record.updated_by,
        event_id: selectedEvent.value!.event_id,
        remarks: record.remarks || null
      }))

      // Update the store's state
      attendances.value = mappedAttendances
      console.log('Mapped attendances with unit information:', mappedAttendances)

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
          check_in_method: record.check_in_method || 'manual',
          qr_scanned_at: record.check_in_method === 'qr_scan' ? now : null,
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
          remarks: record.remarks || null,
          check_in_method: record.check_in_method || 'manual',
          qr_scanned_at: record.check_in_method === 'qr_scan' ? now : null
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

  // Quick QR attendance marking (for scanner)
  const markQRAttendance = async (memberId: string, attendanceStatus: string = 'Present on Vardi', customTime?: string) => {
    if (!selectedEvent.value?.event_id) {
      return {
        success: false,
        message: 'No event selected'
      }
    }

    loading.value = true
    try {
      const now = new Date().toISOString()
      const currentTime = customTime || new Date().toLocaleTimeString('en-IN', { 
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      })

      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        return {
          success: false,
          message: 'User not authenticated'
        }
      }

      // Check if attendance already exists
      const { data: existingAttendance, error: checkError } = await supabase
        .from('sevadal_attendance')
        .select('id')
        .eq('member_id', memberId)
        .eq('event_id', selectedEvent.value.event_id)
        .single()

      if (checkError && checkError.code !== 'PGRST116') {
        return {
          success: false,
          message: 'Error checking existing attendance'
        }
      }

      // For QR scans, always set attendance_status to 'Present on Vardi'
      const qrAttendanceStatus = 'Present on Vardi'

      const attendanceRecord = {
        member_id: memberId,
        event_id: selectedEvent.value.event_id,
        attendance_status: qrAttendanceStatus,
        attendance_time: currentTime, // Use custom time or current time
        attendance_date: selectedEvent.value.event_date,
        remarks: null,
        check_in_method: 'qr_scan' as const,
        qr_scanned_at: now,
        marked_by: user.id,
        updated_by: user.id
      }

      let result
      if (existingAttendance) {
        // Update existing record
        const { error } = await supabase
          .from('sevadal_attendance')
          .update({
            ...attendanceRecord,
            updated_at: now
          } as any)
          .eq('id', (existingAttendance as any).id)

        result = { error, message: 'Attendance updated successfully' }
      } else {
        // Insert new record
        const { error } = await supabase
          .from('sevadal_attendance')
          .insert({
            ...attendanceRecord,
            created_at: now
          })

        result = { error, message: 'Attendance marked successfully' }
      }

      if (result.error) {
        return {
          success: false,
          message: 'Failed to mark attendance'
        }
      }

      // Refresh attendance list
      await fetchAttendances()

      return {
        success: true,
        message: result.message
      }
    } catch (err) {
      console.error('Error marking QR attendance:', err)
      return {
        success: false,
        message: 'Failed to mark attendance'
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

  // Advanced attendance report using RPC function
  const getAttendanceReport = async (
    startDate: string, 
    endDate: string, 
    limit: number = 1000, 
    offset: number = 0
  ): Promise<AttendanceReportResponse> => {
    loading.value = true
    error.value = null
    
    try {
      console.log('Fetching advanced attendance report via RPC...')
      
      const { data, error: rpcError } = await supabase.rpc('get_attendance_report', {
        p_start_date: startDate,
        p_end_date: endDate,
        p_limit: limit,
        p_offset: offset
      })

      if (rpcError) {
        console.error('Error calling get_attendance_report RPC:', rpcError)
        throw rpcError
      }

      if (!data) {
        throw new Error('No attendance report data returned from RPC')
      }

      console.log('Advanced attendance report fetched successfully:', data)

      return {
        success: true,
        data: data as AttendanceReportResponse['data']
      }
    } catch (err) {
      console.error('Error fetching attendance report:', err)
      error.value = err instanceof Error ? err.message : 'Failed to fetch attendance report'
      
      return {
        success: false,
        message: error.value,
        error: err instanceof Error ? err : new Error('Failed to fetch attendance report')
      }
    } finally {
      loading.value = false
    }
  }

  // Get unit statistics for selected event
  const getUnitStatistics = async (): Promise<{ success: boolean; data?: any; error?: Error }> => {
    if (!selectedEvent.value?.event_id) {
      return {
        success: false,
        error: new Error('No event selected')
      }
    }

    try {
      const { data, error: rpcError } = await supabase.rpc('get_event_attendance_with_units', {
        p_event_id: selectedEvent.value.event_id,
        p_gender: genderFilter.value || null
      })

      if (rpcError) {
        throw rpcError
      }

      // Process the table data to create unit statistics
      const attendanceData = data as any[] || []
      const unitMap = new Map()
      
      // Aggregate data by unit
      attendanceData.forEach(record => {
        const unitId = record.unit_id || 'unknown'
        const unitName = record.unit_name || 'Unknown Unit'
        const unitNumber = record.unit_number || 0
        
        if (!unitMap.has(unitId)) {
          unitMap.set(unitId, {
            unit_id: unitId,
            unit_number: unitNumber,
            unit_name: unitName,
            total_members: 0,
            present_members: 0,
            male_present: 0,
            female_present: 0,
            attendance_rate: 0
          })
        }
        
        const unit = unitMap.get(unitId)
        unit.total_members++
        
        if (record.attendance_status === 'Present' || record.attendance_status === 'Present on Vardi') {
          unit.present_members++
          if (record.gender === 'male') unit.male_present++
          if (record.gender === 'female') unit.female_present++
        }
      })
      
      // Calculate attendance rates
      const unitStatistics = Array.from(unitMap.values()).map(unit => ({
        ...unit,
        attendance_rate: unit.total_members > 0 ? 
          Math.round((unit.present_members / unit.total_members) * 100 * 100) / 100 : 0
      }))
      
      // Calculate overall summary
      const totalMembers = attendanceData.length
      const presentCount = attendanceData.filter(r => 
        r.attendance_status === 'Present' || r.attendance_status === 'Present on Vardi'
      ).length
      const malePresent = attendanceData.filter(r => 
        r.attendance_status === 'Present' || r.attendance_status === 'Present on Vardi'
      ).filter(r => r.gender === 'male').length
      const femalePresent = attendanceData.filter(r => 
        r.attendance_status === 'Present' || r.attendance_status === 'Present on Vardi'
      ).filter(r => r.gender === 'female').length
      
      return {
        success: true,
        data: {
          summary: {
            total_members: totalMembers,
            present_count: presentCount,
            absent_count: totalMembers - presentCount,
            male_present: malePresent,
            female_present: femalePresent,
            attendance_rate: totalMembers > 0 ? 
              Math.round((presentCount / totalMembers) * 100 * 100) / 100 : 0
          },
          unit_statistics: unitStatistics.sort((a, b) => a.unit_number - b.unit_number)
        }
      }
    } catch (err) {
      console.error('Error fetching unit statistics:', err)
      return {
        success: false,
        error: err instanceof Error ? err : new Error('Failed to fetch unit statistics')
      }
    }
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
    markQRAttendance,
    exportToCSV,
    getAttendanceReport,
    getUnitStatistics
  }
})