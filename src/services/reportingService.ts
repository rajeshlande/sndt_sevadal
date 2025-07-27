import { ref, computed, readonly } from 'vue'
import { defineStore } from 'pinia'
import { supabase } from '@/lib/supabase';
import type { Member } from '@/types/sevadalMember';

// Essential interfaces for reporting
export interface ReportFilter {
  dateFrom: string
  dateTo: string
  zones?: string[]
  kshetras?: string[]
  units?: string[]
  events?: string[]
  members?: string[]
  attendanceStatus?: ('Present' | 'Absent' | 'Present on Vardi')[]
}

export interface AttendanceReport {
  id: string
  memberName: string
  memberId: string
  zone: string
  kshetra: string
  unit: string
  eventName: string
  eventDate: string
  attendanceStatus: 'Present' | 'Absent' | 'Present on Vardi'
  checkInTime?: string
  notes?: string
}

export interface MemberSummary {
  memberId: string
  memberName: string
  zone: string
  kshetra: string
  unit: string
  totalEvents: number
  attendedEvents: number
  attendanceRate: number
  lastAttendance: string
}

export interface ExportOptions {
  format: 'pdf' | 'excel' | 'csv'
  template: 'standard' | 'detailed' | 'summary'
  includeCharts: boolean
  includeFilters: boolean
}

// Enhanced reporting service store
export const useReportingService = defineStore('reporting', () => {
  // Loading states
  const isLoadingReports = ref(false)
  const isLoadingSummaries = ref(false)
  const isExporting = ref(false)

  // Error states
  const reportsError = ref<string | null>(null)
  const summariesError = ref<string | null>(null)
  const exportError = ref<string | null>(null)

  // Data states
  const attendanceReports = ref<AttendanceReport[]>([])
  const memberSummaries = ref<MemberSummary[]>([])

  // Filter state
  const currentFilter = ref<ReportFilter>({
    dateFrom: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    dateTo: new Date().toISOString().split('T')[0]
  })

  // API methods
  const generateAttendanceReport = async (filter: ReportFilter): Promise<AttendanceReport[]> => {
    isLoadingReports.value = true
    reportsError.value = null
    
    try {
      // TODO: Implement actual API call
      attendanceReports.value = []
      return []
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
      reportsError.value = errorMessage
      throw error
    } finally {
      isLoadingReports.value = false
    }
  }

  const generateMemberSummary = async (filter: ReportFilter): Promise<MemberSummary[]> => {
    isLoadingSummaries.value = true
    summariesError.value = null
    
    try {
      // TODO: Implement actual API call
      memberSummaries.value = []
      return []
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
      summariesError.value = errorMessage
      throw error
    } finally {
      isLoadingSummaries.value = false
    }
  }

  const exportReport = async (
    reportType: 'attendance' | 'member-summary',
    options: ExportOptions
  ): Promise<string> => {
    isExporting.value = true
    exportError.value = null
    
    try {
      // TODO: Implement actual export functionality
      const fileName = `${reportType}-report-${Date.now()}.${options.format}`
      return `https://example.com/downloads/${fileName}`
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
      exportError.value = errorMessage
      throw error
    } finally {
      isExporting.value = false
    }
  }

  // Computed properties
  const totalReports = computed(() => attendanceReports.value.length)
  const totalMembers = computed(() => memberSummaries.value.length)
  const averageAttendanceRate = computed(() => {
    if (memberSummaries.value.length === 0) return 0
    const total = memberSummaries.value.reduce((sum, member) => sum + member.attendanceRate, 0)
    return Math.round(total / memberSummaries.value.length)
  })

  return {
    // State
    isLoadingReports: readonly(isLoadingReports),
    isLoadingSummaries: readonly(isLoadingSummaries),
    isExporting: readonly(isExporting),
    
    reportsError: readonly(reportsError),
    summariesError: readonly(summariesError),
    exportError: readonly(exportError),
    
    attendanceReports: readonly(attendanceReports),
    memberSummaries: readonly(memberSummaries),
    currentFilter: readonly(currentFilter),
    
    // Methods
    generateAttendanceReport,
    generateMemberSummary,
    exportReport,
    
    // Computed
    totalReports,
    totalMembers,
    averageAttendanceRate
  }
})

// Returns a list of sevadars with attendance percentage for the given date range, showing all active members
export async function fetchSevadalAttendanceSummary(from: string, to: string, gender?: string) {
  // 1. Get all active members (optionally filter by gender)
  let memberQuery = supabase
    .from('sevadal_members')
    .select('id, full_name, gender, group_local')
    .eq('status', 'Active');
  if (gender) {
    memberQuery = memberQuery.eq('gender', gender);
  }
  const { data: members, error: memberError } = await memberQuery;
  if (memberError) throw memberError;
  if (!members) return [];

  // 2. Get all attendance records in the range from the view
  const { data: records, error } = await supabase
    .from('sevadal_attendance_view')
    .select('member_id, status, event_date')
    .gte('event_date', from)
    .lte('event_date', to);
  if (error) throw error;

  // 3. For each member, calculate attendance percentage
  let idx = 1;
  return members.map(m => {
    const memberRecords = (records || []).filter(r => r.member_id === m.id);
    const total = memberRecords.length;
    const present = memberRecords.filter(r => r.status === 'Present' || r.status === 'Present on Vardi').length;
    return {
      id: m.id,
      no: idx++,
      name: m.full_name,
      gender: m.gender,
      sevaGroup: m.group_local,
      percentage: total > 0 ? (present / total) * 100 : 0,
    };
  });
}

// Returns attendance records for a sevadal member in the given date range using the attendance view
export async function fetchSevadalAttendanceRecords(sevadalId: string, from: string, to: string) {
  const { data, error } = await supabase
    .from('sevadal_attendance_view')
    .select('event_date, status, event_name, attendance_time')
    .eq('member_id', sevadalId)
    .gte('event_date', from)
    .lte('event_date', to)
    .order('event_date', { ascending: true });
  if (error) throw error;
  if (!data) return [];
  return data.map(rec => ({
    date: rec.event_date,
    status: rec.status,
    event: rec.event_name,
    time: rec.attendance_time,
  }));
}