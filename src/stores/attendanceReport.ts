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
  const filterType = ref<'monthly' | 'quarterly' | 'semi-annual' | 'annual' | 'custom'>('monthly')
  const dateRange = ref<DateRange>(getDateRangeForFilter('monthly'))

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
      // Ensure we have the latest data
      await fetchAttendance(dateRange.value)

      const doc = new jsPDF()
      
      // Add title
      doc.setFontSize(16)
      doc.text('Sevadal Member Attendance Report Unit 1853', 14, 15)
      
      // Add date range with proper formatting
      doc.setFontSize(10)
      const formattedStartDate = dateRange.value.start ? formatDateIST(dateRange.value.start) : 'N/A'
      const formattedEndDate = dateRange.value.end ? formatDateIST(dateRange.value.end) : 'N/A'
      doc.text(`Period: ${formattedStartDate} to ${formattedEndDate}`, 14, 25)

      // Calculate gender-wise statistics with null checks
      const maleMembers = members.value.filter(m => m?.gender?.toLowerCase() === 'male')
      const femaleMembers = members.value.filter(m => m?.gender?.toLowerCase() === 'female')
      const otherMembers = members.value.filter(m => !m?.gender || (m.gender.toLowerCase() !== 'male' && m.gender.toLowerCase() !== 'female'))
      
      const calculateStats = (memberList: typeof members.value) => {
        if (!memberList.length) return {
          total: 0,
          present: 0,
          absent: 0,
          totalEvents: events.value.length,
          percentage: 0
        }

        const totalEvents = events.value.length
        const present = memberList.reduce((sum, m) => {
          const memberPresent = Object.values(m?.attendance || {}).filter(a => a?.status === 'Present' || a?.status === 'Present on Vardi').length
          return sum + memberPresent
        }, 0)
        const absent = memberList.reduce((sum, m) => {
          const memberAbsent = Object.values(m?.attendance || {}).filter(a => a?.status === 'Absent').length
          return sum + memberAbsent
        }, 0)
        const total = memberList.length

        return {
          total,
          present,
          absent,
          totalEvents,
          percentage: total && totalEvents ? (present / (total * totalEvents)) * 100 : 0
        }
      }

      const maleStats = calculateStats(maleMembers)
      const femaleStats = calculateStats(femaleMembers)
      const otherStats = calculateStats(otherMembers)

      // Add summary table
      autoTable(doc, {
        startY: 35,
        head: [['Category', 'Total Members', 'Present', 'Absent', 'Total Events', 'Attendance %']],
        body: [
          ['Male Members', maleStats.total, maleStats.present, maleStats.absent, maleStats.totalEvents, maleStats.percentage.toFixed(1) + '%'],
          ['Female Members', femaleStats.total, femaleStats.present, femaleStats.absent, femaleStats.totalEvents, femaleStats.percentage.toFixed(1) + '%'],
          ['Other Members', otherStats.total, otherStats.present, otherStats.absent, otherStats.totalEvents, otherStats.percentage.toFixed(1) + '%'],
          ['Total', members.value.length, maleStats.present + femaleStats.present + otherStats.present, 
           maleStats.absent + femaleStats.absent + otherStats.absent, 
           maleStats.totalEvents, 
           ((maleStats.present + femaleStats.present + otherStats.present) / (members.value.length * maleStats.totalEvents) * 100).toFixed(1) + '%']
        ],
        theme: 'grid',
        headStyles: { fillColor: [41, 128, 185], textColor: 255 },
        styles: { fontSize: 8, cellPadding: 2 },
        columnStyles: {
          0: { cellWidth: 40 },
          1: { cellWidth: 25 },
          2: { cellWidth: 25 },
          3: { cellWidth: 25 },
          4: { cellWidth: 25 },
          5: { cellWidth: 25 }
        }
      })

      // Get the Y position after the summary table
      const summaryTableEndY = (doc as any).lastAutoTable.finalY + 10

      // Add Male Members Summary
      if (maleMembers.length > 0) {
        doc.setFontSize(12)
        doc.text('Male Members Summary', 14, summaryTableEndY)
        
        const maleMemberStats = maleMembers.map(member => {
          const present = Object.values(member?.attendance || {}).filter(a => a?.status === 'Present' || a?.status === 'Present on Vardi').length
          const absent = Object.values(member?.attendance || {}).filter(a => a?.status === 'Absent').length
          const totalEvents = events.value.length
          const percentage = totalEvents ? (present / totalEvents) * 100 : 0

          return [
            member?.full_name || 'N/A',
            present,
            absent,
            totalEvents,
            percentage.toFixed(1) + '%'
          ]
        })

        autoTable(doc, {
          startY: summaryTableEndY + 5,
          head: [['Member Name', 'Present', 'Absent', 'Total Events', 'Attendance %']],
          body: maleMemberStats,
          theme: 'grid',
          headStyles: { fillColor: [41, 128, 185], textColor: 255 },
          styles: { fontSize: 8, cellPadding: 2 },
          columnStyles: {
            0: { cellWidth: 50 },
            1: { cellWidth: 25 },
            2: { cellWidth: 25 },
            3: { cellWidth: 25 },
            4: { cellWidth: 25 }
          }
        })
      }

      // Get the Y position after the male members summary
      const maleSummaryEndY = (doc as any).lastAutoTable.finalY + 10

      // Add Male Members Event-wise Attendance
      if (maleMembers.length > 0 && events.value.length > 0) {
        doc.setFontSize(12)
        doc.text('Male Members Event-wise Attendance', 14, maleSummaryEndY)
        
        const eventHeaders = events.value.map(event => formatDateIST(event.event_date))
        const maleEventData = maleMembers.map(member => {
          const row = [member?.full_name || 'N/A']
          events.value.forEach(event => {
            const status = member?.attendance?.[event.event_id]?.status || 'Absent'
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
          startY: maleSummaryEndY + 5,
          head: [['Member Name', ...eventHeaders]],
          body: maleEventData,
          theme: 'grid',
          headStyles: { fillColor: [41, 128, 185], textColor: 255 },
          styles: { fontSize: 8, cellPadding: 2 },
          columnStyles: {
            0: { cellWidth: 40 }
          },
          didParseCell: function(data) {
            if (data.column.index > 0) {
              const status = data.cell.text[0]
              if (status === 'P') {
                data.cell.styles.textColor = [25, 118, 210] // Blue for Present
              } else if (status === 'PV') {
                data.cell.styles.textColor = [46, 125, 50] // Green for Present on Vardi
              } else if (status === 'A') {
                data.cell.styles.textColor = [211, 47, 47] // Red for Absent
              }
            }
          }
        })
      }

      // Get the Y position after the male event-wise table
      const maleEventEndY = (doc as any).lastAutoTable.finalY + 10

      // Add Female Members Summary
      if (femaleMembers.length > 0) {
        doc.setFontSize(12)
        doc.text('Female Members Summary', 14, maleEventEndY)
        
        const femaleMemberStats = femaleMembers.map(member => {
          const present = Object.values(member?.attendance || {}).filter(a => a?.status === 'Present' || a?.status === 'Present on Vardi').length
          const absent = Object.values(member?.attendance || {}).filter(a => a?.status === 'Absent').length
          const totalEvents = events.value.length
          const percentage = totalEvents ? (present / totalEvents) * 100 : 0

          return [
            member?.full_name || 'N/A',
            present,
            absent,
            totalEvents,
            percentage.toFixed(1) + '%'
          ]
        })

        autoTable(doc, {
          startY: maleEventEndY + 5,
          head: [['Member Name', 'Present', 'Absent', 'Total Events', 'Attendance %']],
          body: femaleMemberStats,
          theme: 'grid',
          headStyles: { fillColor: [41, 128, 185], textColor: 255 },
          styles: { fontSize: 8, cellPadding: 2 },
          columnStyles: {
            0: { cellWidth: 50 },
            1: { cellWidth: 25 },
            2: { cellWidth: 25 },
            3: { cellWidth: 25 },
            4: { cellWidth: 25 }
          }
        })
      }

      // Get the Y position after the female members summary
      const femaleSummaryEndY = (doc as any).lastAutoTable.finalY + 10

      // Add Female Members Event-wise Attendance
      if (femaleMembers.length > 0 && events.value.length > 0) {
        doc.setFontSize(12)
        doc.text('Female Members Event-wise Attendance', 14, femaleSummaryEndY)
        
        const eventHeaders = events.value.map(event => formatDateIST(event.event_date))
        const femaleEventData = femaleMembers.map(member => {
          const row = [member?.full_name || 'N/A']
          events.value.forEach(event => {
            const status = member?.attendance?.[event.event_id]?.status || 'Absent'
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
          startY: femaleSummaryEndY + 5,
          head: [['Member Name', ...eventHeaders]],
          body: femaleEventData,
          theme: 'grid',
          headStyles: { fillColor: [41, 128, 185], textColor: 255 },
          styles: { fontSize: 8, cellPadding: 2 },
          columnStyles: {
            0: { cellWidth: 40 }
          },
          didParseCell: function(data) {
            if (data.column.index > 0) {
              const status = data.cell.text[0]
              if (status === 'P') {
                data.cell.styles.textColor = [25, 118, 210] // Blue for Present
              } else if (status === 'PV') {
                data.cell.styles.textColor = [46, 125, 50] // Green for Present on Vardi
              } else if (status === 'A') {
                data.cell.styles.textColor = [211, 47, 47] // Red for Absent
              }
            }
          }
        })
      }

      // Add legend
      const legendY = (doc as any).lastAutoTable.finalY + 10
      doc.setFontSize(8)
      doc.text('Legend:', 14, legendY)
      doc.text('P - Present', 14, legendY + 5)
      doc.text('PV - Present on Vardi', 14, legendY + 10)
      doc.text('A - Absent', 14, legendY + 15)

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