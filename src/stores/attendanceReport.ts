import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase } from '@/lib/supabase'
import { formatDateIST, getDateRangeForFilter } from '@/utils/dateUtils'
import type { Event } from '@/types/event'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

interface MemberAttendance {
  member_id: string
  full_name: string
  gender: string
  attendance: {
    [eventId: string]: {
      status: 'Present' | 'Present on Vardi' | 'Absent'
      date: string
      time?: string
      remarks?: string
    }
  }
  stats: {
    present: number
    presentOnVardi: number
    absent: number
    totalEvents: number
    percentage: number
  }
}

interface DateRange {
  start: string
  end: string
}

export const useAttendanceReportStore = defineStore('attendanceReport', () => {
  const loading = ref(false)
  const error = ref<string | null>(null)
  const members = ref<MemberAttendance[]>([])
  const events = ref<Event[]>([])
  const dateRange = ref<DateRange>({
    start: '',
    end: ''
  })
  const filterType = ref<'monthly' | 'quarterly' | 'semi-annual' | 'annual' | 'custom'>('monthly')

  // Fetch completed events within date range
  const fetchEvents = async (range: DateRange) => {
    loading.value = true
    error.value = null
    try {
      console.log('Fetching events for range:', range)
      const { data, error: fetchError } = await supabase
        .from('events')
        .select('*')
        .gte('event_date', range.start)
        .lte('event_date', range.end)
        .order('event_date', { ascending: true })

      if (fetchError) {
        console.error('Error fetching events:', fetchError)
        throw fetchError
      }

      console.log('Fetched events:', data)
      events.value = (data as unknown as Event[]) || []
      return data
    } catch (err) {
      console.error('Error fetching events:', err)
      error.value = err instanceof Error ? err.message : 'Failed to fetch events'
      return []
    } finally {
      loading.value = false
    }
  }

  // Fetch attendance records for members
  const fetchAttendance = async (range: DateRange) => {
    loading.value = true
    error.value = null
    try {
      // First fetch all active members
      const { data: membersData, error: membersError } = await supabase
        .from('sevadal_members')
        .select('id, full_name, gender')
        .eq('status', 'Active')

      if (membersError) throw membersError

      // Then fetch attendance records for the date range
      const { data: attendanceData, error: attendanceError } = await supabase
        .from('sevadal_attendance')
        .select('*')
        .gte('attendance_date', range.start)
        .lte('attendance_date', range.end)

      if (attendanceError) throw attendanceError

      console.log('Total events in range:', events.value.length)
      console.log('Events:', events.value)

      // Process and organize the data
      const memberAttendance: MemberAttendance[] = (membersData || []).map(member => {
        const memberAttendanceRecords = (attendanceData || []).filter(
          record => record.member_id === member.id
        )

        const attendance: { [key: string]: any } = {}
        let present = 0
        let presentOnVardi = 0
        let absent = 0

        // Initialize attendance for all events in the date range
        events.value.forEach(event => {
          attendance[event.event_id] = {
            status: 'Absent',
            date: event.event_date
          }
        })

        // Update attendance based on actual records
        memberAttendanceRecords.forEach(record => {
          const eventId = record.event_id as string
          attendance[eventId] = {
            status: record.attendance_status,
            date: record.attendance_date,
            time: record.attendance_time,
            remarks: record.remarks
          }

          // Count attendance status
          if (record.attendance_status === 'Present' || record.attendance_status === 'Present on Vardi') {
            present++
          } else if (record.attendance_status === 'Absent') {
            absent++
          }
        })

        const totalEvents = events.value.length
        console.log(`Member ${member.full_name} - Total Events: ${totalEvents}`)
        
        const percentage = totalEvents > 0 
          ? (present / totalEvents) * 100 
          : 0

        return {
          member_id: member.id as string,
          full_name: member.full_name as string,
          gender: member.gender as string,
          attendance,
          stats: {
            present,
            presentOnVardi: 0, // Not counting separately as per requirement
            absent,
            totalEvents,
            percentage
          }
        }
      })

      members.value = memberAttendance
      return memberAttendance
    } catch (err) {
      console.error('Error fetching attendance:', err)
      error.value = err instanceof Error ? err.message : 'Failed to fetch attendance'
      return []
    } finally {
      loading.value = false
    }
  }

  // Update date range based on filter type
  const updateDateRange = (type: 'monthly' | 'quarterly' | 'semi-annual' | 'annual' | 'custom', customRange?: DateRange) => {
    filterType.value = type
    if (type === 'custom' && customRange) {
      dateRange.value = customRange
    } else {
      dateRange.value = getDateRangeForFilter(type)
    }
  }

  // Load report data
  const loadReport = async (type: 'monthly' | 'quarterly' | 'semi-annual' | 'annual' | 'custom', customRange?: DateRange) => {
    updateDateRange(type, customRange)
    await fetchEvents(dateRange.value)
    await fetchAttendance(dateRange.value)
  }

  // Export to CSV
  const exportToCSV = () => {
    const headers = ['Member Name', 'Gender', 'Present', 'Absent', 'Total Events', 'Attendance %']
    const csvContent = [
      headers.join(','),
      ...members.value.map(member => [
        member.full_name,
        member.gender,
        member.stats.present,
        member.stats.absent,
        member.stats.totalEvents,
        member.stats.percentage.toFixed(2)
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

  // Export to PDF
  const exportToPDF = async () => {
    try {
      const doc = new jsPDF()
      
      // Add title
      doc.setFontSize(16)
      doc.text('Sevadal Member Attendance Report Unit 1853', 14, 15)
      
      // Add date range
      doc.setFontSize(10)
      doc.text(`Period: ${formatDateIST(dateRange.value.start)} to ${formatDateIST(dateRange.value.end)}`, 14, 25)
      
      // Add summary table
      autoTable(doc, {
        startY: 35,
        head: [['Member Name', 'Gender', 'Present', 'Absent', 'Total Events', 'Attendance %']],
        body: members.value.map(member => [
          member.full_name,
          member.gender,
          member.stats.present.toString(),
          member.stats.absent.toString(),
          member.stats.totalEvents.toString(),
          member.stats.percentage.toFixed(1) + '%'
        ]),
        theme: 'grid',
        headStyles: { fillColor: [41, 128, 185], textColor: 255 },
        styles: { fontSize: 8, cellPadding: 2 },
        columnStyles: {
          0: { cellWidth: 40 },
          1: { cellWidth: 20 },
          2: { cellWidth: 20 },
          3: { cellWidth: 20 },
          4: { cellWidth: 25 },
          5: { cellWidth: 25 }
        }
      })

      // Get the Y position after the first table
      const firstTableEndY = (doc as any).lastAutoTable.finalY

      // Add event-wise attendance table
      const eventHeaders = events.value.map(event => formatDateIST(event.event_date))
      const eventData = members.value.map(member => {
        const row = [member.full_name]
        events.value.forEach(event => {
          const status = member.attendance[event.event_id]?.status || 'Absent'
          let statusCode = 'A'
          if (status === 'Present') {
            statusCode = 'P'
          } else if (status === 'Present on Vardi') {
            statusCode = 'PV'
          }
          row.push(statusCode)
        })
        return row
      })

      autoTable(doc, {
        startY: firstTableEndY + 10,
        head: [['Member Name', ...eventHeaders]],
        body: eventData,
        theme: 'grid',
        headStyles: { fillColor: [41, 128, 185], textColor: 255 },
        styles: { fontSize: 8, cellPadding: 2 },
        columnStyles: {
          0: { cellWidth: 40 }
        },
        didParseCell: function(data) {
          // Add color coding for attendance status
          if (data.column.index > 0) { // Skip the member name column
            const status = data.cell.text[0]
            if (status === '🟦') {
              data.cell.styles.textColor = [25, 118, 210] // Blue for Present
            } else if (status === '✅') {
              data.cell.styles.textColor = [46, 125, 50] // Green for Present on Vardi
            } else if (status === '❌') {
              data.cell.styles.textColor = [211, 47, 47] // Red for Absent
            }
          }
        }
      })

      // Add legend
      const legendY = (doc as any).lastAutoTable.finalY + 10
      doc.setFontSize(8)
      doc.text('Abbreviation:', 14, legendY)
      doc.text('Present on Vardi (PV)', 14, legendY + 5)
      doc.text('Present (P)', 14, legendY + 10)
      doc.text('Absent (A)', 14, legendY + 15)

      // Save the PDF
      doc.save(`attendance_report_${new Date().toISOString().split('T')[0]}.pdf`)
    } catch (err) {
      console.error('Error generating PDF:', err)
      throw new Error('Failed to generate PDF report')
    }
  }

  return {
    loading,
    error,
    members,
    events,
    dateRange,
    filterType,
    loadReport,
    exportToCSV,
    exportToPDF
  }
}) 