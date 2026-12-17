import { toISTDateString } from '@/utils/dateUtils'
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
    dateFrom: toISTDateString(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)), // IST (skills audit MW-1)
    dateTo: new Date().toISOString().split('T')[0]
  })

  // API methods
  const generateAttendanceReport = async (filter: ReportFilter): Promise<AttendanceReport[]> => {
    isLoadingReports.value = true
    reportsError.value = null
    
    try {
      let query = supabase
        .from('sevadal_attendance_view')
        .select(`
          member_id,
          full_name,
          zone,
          kshetra,
          unit,
          event_name,
          event_date,
          status,
          attendance_time,
          notes
        `)
        .gte('event_date', filter.dateFrom)
        .lte('event_date', filter.dateTo)

      // Apply additional filters
      if (filter.zones && filter.zones.length > 0) {
        query = query.in('zone', filter.zones)
      }
      if (filter.kshetras && filter.kshetras.length > 0) {
        query = query.in('kshetra', filter.kshetras)
      }
      if (filter.units && filter.units.length > 0) {
        query = query.in('unit', filter.units)
      }
      if (filter.events && filter.events.length > 0) {
        query = query.in('event_name', filter.events)
      }
      if (filter.members && filter.members.length > 0) {
        query = query.in('member_id', filter.members)
      }
      if (filter.attendanceStatus && filter.attendanceStatus.length > 0) {
        query = query.in('status', filter.attendanceStatus)
      }

      const { data, error } = await query.order('event_date', { ascending: false })

      if (error) throw error

      // Type the data properly
      type AttendanceRecord = {
        member_id?: string
        full_name?: string
        zone?: string
        kshetra?: string
        unit?: string
        event_name?: string
        event_date?: string
        status?: string
        attendance_time?: string
        notes?: string
      }

      const reports: AttendanceReport[] = (data as AttendanceRecord[] || []).map(record => ({
        id: `${record.member_id || ''}-${record.event_date || ''}-${record.event_name || ''}`,
        memberName: record.full_name || 'Unknown',
        memberId: record.member_id || '',
        zone: record.zone || 'Unknown',
        kshetra: record.kshetra || 'Unknown',
        unit: record.unit || 'Unknown',
        eventName: record.event_name || 'Unknown Event',
        eventDate: record.event_date || '',
        attendanceStatus: (record.status as 'Present' | 'Absent' | 'Present on Vardi') || 'Absent',
        checkInTime: record.attendance_time || undefined,
        notes: record.notes || undefined
      }))

      attendanceReports.value = reports
      return reports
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
      // First, get attendance reports for the filtered period
      const attendanceData = await generateAttendanceReport(filter)
      
      // Group by member and calculate statistics
      const memberStats = new Map<string, {
        memberName: string
        zone: string
        kshetra: string
        unit: string
        totalEvents: number
        attendedEvents: number
        lastAttendance: string
      }>()

      attendanceData.forEach(record => {
        const existing = memberStats.get(record.memberId) || {
          memberName: record.memberName,
          zone: record.zone,
          kshetra: record.kshetra,
          unit: record.unit,
          totalEvents: 0,
          attendedEvents: 0,
          lastAttendance: record.eventDate
        }

        existing.totalEvents++
        if (record.attendanceStatus === 'Present' || record.attendanceStatus === 'Present on Vardi') {
          existing.attendedEvents++
        }

        // Update last attendance if this event is more recent
        if (record.eventDate > existing.lastAttendance) {
          existing.lastAttendance = record.eventDate
        }

        memberStats.set(record.memberId, existing)
      })

      const summaries: MemberSummary[] = Array.from(memberStats.entries()).map(([memberId, stats]) => ({
        memberId,
        memberName: stats.memberName,
        zone: stats.zone,
        kshetra: stats.kshetra,
        unit: stats.unit,
        totalEvents: stats.totalEvents,
        attendedEvents: stats.attendedEvents,
        attendanceRate: stats.totalEvents > 0 ? Math.round((stats.attendedEvents / stats.totalEvents) * 100) : 0,
        lastAttendance: stats.lastAttendance
      }))

      memberSummaries.value = summaries
      return summaries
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
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
      const fileName = `${reportType}-report-${timestamp}`
      
      if (options.format === 'pdf') {
        // PDF export using jsPDF
        const jsPDF = await import('jspdf')
        const autoTable = await import('jspdf-autotable')
        
        const doc = new jsPDF.default()
        
        // Add title
        doc.setFontSize(16)
        doc.text(`${reportType === 'attendance' ? 'Attendance' : 'Member Summary'} Report`, 14, 20)
        
        // Add generation date
        doc.setFontSize(10)
        doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 30)
        
        // Get data based on report type
        const data = reportType === 'attendance' ? attendanceReports.value : memberSummaries.value
        
        if (data.length === 0) {
          doc.text('No data available for the selected filters', 14, 50)
        } else {
          // Define columns based on report type
          const columns = reportType === 'attendance' 
            ? ['Member Name', 'Event', 'Date', 'Status', 'Zone', 'Unit']
            : ['Member Name', 'Zone', 'Unit', 'Total Events', 'Attended', 'Attendance Rate']
          
          // Prepare table data
          const tableData = data.map(item => {
            if (reportType === 'attendance') {
              const attendanceItem = item as AttendanceReport
              return [
                attendanceItem.memberName,
                attendanceItem.eventName,
                attendanceItem.eventDate,
                attendanceItem.attendanceStatus,
                attendanceItem.zone,
                attendanceItem.unit
              ]
            } else {
              const summaryItem = item as MemberSummary
              return [
                summaryItem.memberName,
                summaryItem.zone,
                summaryItem.unit,
                summaryItem.totalEvents.toString(),
                summaryItem.attendedEvents.toString(),
                `${summaryItem.attendanceRate}%`
              ]
            }
          })
          
          // Add table to PDF
          autoTable.default(doc, {
            head: [columns],
            body: tableData,
            startY: 40,
            styles: { fontSize: 8 },
            headStyles: { fillColor: [66, 66, 66] }
          })
        }
        
        // Save the PDF
        doc.save(`${fileName}.pdf`)
        return `${fileName}.pdf`
        
      } else if (options.format === 'excel') {
        // Excel export using ExcelJS
        const ExcelJS = await import('exceljs')
        const workbook = new ExcelJS.Workbook()
        const worksheet = workbook.addWorksheet('Report')
        
        // Add title
        worksheet.mergeCells('A1:F1')
        worksheet.getCell('A1').value = `${reportType === 'attendance' ? 'Attendance' : 'Member Summary'} Report`
        worksheet.getCell('A1').font = { bold: true, size: 16 }
        
        // Add generation date
        worksheet.getCell('A2').value = `Generated: ${new Date().toLocaleDateString()}`
        
        // Get data based on report type
        const data = reportType === 'attendance' ? attendanceReports.value : memberSummaries.value
        
        if (data.length > 0) {
          // Define headers based on report type
          const headers = reportType === 'attendance'
            ? ['Member Name', 'Event', 'Date', 'Status', 'Zone', 'Unit']
            : ['Member Name', 'Zone', 'Unit', 'Total Events', 'Attended', 'Attendance Rate']
          
          // Add headers
          const headerRow = worksheet.addRow(headers)
          headerRow.font = { bold: true }
          
          // Add data rows
          data.forEach(item => {
            if (reportType === 'attendance') {
              const attendanceItem = item as AttendanceReport
              worksheet.addRow([
                attendanceItem.memberName,
                attendanceItem.eventName,
                attendanceItem.eventDate,
                attendanceItem.attendanceStatus,
                attendanceItem.zone,
                attendanceItem.unit
              ])
            } else {
              const summaryItem = item as MemberSummary
              worksheet.addRow([
                summaryItem.memberName,
                summaryItem.zone,
                summaryItem.unit,
                summaryItem.totalEvents,
                summaryItem.attendedEvents,
                summaryItem.attendanceRate
              ])
            }
          })
          
          // Auto-fit columns
          worksheet.columns.forEach(column => {
            if (column.eachCell) {
              column.eachCell((cell) => {
                cell.alignment = { vertical: 'middle', horizontal: 'left' }
              })
            }
            column.width = 15
          })
        }
        
        // Generate buffer
        const buffer = await workbook.xlsx.writeBuffer()
        
        // Create download link
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `${fileName}.xlsx`
        link.click()
        URL.revokeObjectURL(url)
        
        return `${fileName}.xlsx`
        
      } else if (options.format === 'csv') {
        // CSV export
        const data = reportType === 'attendance' ? attendanceReports.value : memberSummaries.value
        
        if (data.length === 0) {
          throw new Error('No data available for export')
        }
        
        // Define headers based on report type
        const headers = reportType === 'attendance'
          ? ['Member Name', 'Event', 'Date', 'Status', 'Zone', 'Unit']
          : ['Member Name', 'Zone', 'Unit', 'Total Events', 'Attended', 'Attendance Rate']
        
        // Create CSV content
        const csvContent = [
          headers.join(','),
          ...data.map(item => {
            if (reportType === 'attendance') {
              const attendanceItem = item as AttendanceReport
              return [
                `"${attendanceItem.memberName}"`,
                `"${attendanceItem.eventName}"`,
                `"${attendanceItem.eventDate}"`,
                `"${attendanceItem.attendanceStatus}"`,
                `"${attendanceItem.zone}"`,
                `"${attendanceItem.unit}"`
              ].join(',')
            } else {
              const summaryItem = item as MemberSummary
              return [
                `"${summaryItem.memberName}"`,
                `"${summaryItem.zone}"`,
                `"${summaryItem.unit}"`,
                summaryItem.totalEvents,
                summaryItem.attendedEvents,
                summaryItem.attendanceRate
              ].join(',')
            }
          })
        ].join('\n')
        
        // Create download link
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `${fileName}.csv`
        link.click()
        URL.revokeObjectURL(url)
        
        return `${fileName}.csv`
      }
      
      throw new Error(`Unsupported export format: ${options.format}`)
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