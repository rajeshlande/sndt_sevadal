import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase } from '@/lib/supabase'
import { formatDateIST, getDateRangeForFilter } from '@/utils/dateUtils'
import type { Event, EventStatus, EventCategory } from '@/types/event'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'

interface SevadalMember {
  id: string
  full_name: string
  gender: string
  status: string
  designation: string | null
  group_local: string | null
  date_of_admission: string | null
  date_of_belt_badges: string | null
  date_of_enrollment: string | null
}

interface MemberAttendance {
  member_id: string
  full_name: string
  gender: string
  designation?: string
  group_local?: string
  date_of_admission?: string
  date_of_belt_badges?: string
  date_of_enrollment?: string
  stats: {
    present: number
    presentOnVardi: number
    absent: number
    totalEvents: number
    percentage: number
  }
  attendance: {
    [key: string]: {
      date: string
      time?: string
      status: 'Present' | 'Present on Vardi' | 'Absent'
      remarks?: string
    }
  }
}

interface DateRange {
  start: string
  end: string
}

interface AttendanceViewRecord {
  event_id: string
  event_name: string
  member_id: string
  member_name: string
  gender: string
  status: 'Present' | 'Present on Vardi' | 'Absent'
  event_date: string
  attendance_time: string | null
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
    try {
      // Fetch all active members first
      const { data: membersData, error: membersError } = await supabase
        .from('sevadal_members')
        .select('*')
        .eq('status', 'Active')
        .order('full_name')
        .returns<SevadalMember[]>()

      if (membersError) {
        console.error('Error fetching members:', membersError)
        throw new Error('Failed to fetch members')
      }

      console.log('Fetched members:', membersData?.length)
      console.log('Members data:', membersData)

      // Fetch all events in the date range
      const { data: eventsData, error: eventsError } = await supabase
        .from('events')
        .select('*')
        .gte('event_date', range.start)
        .lte('event_date', range.end)
        .order('event_date')
        .returns<Event[]>()

      if (eventsError) {
        console.error('Error fetching events:', eventsError)
        throw new Error('Failed to fetch events')
      }

      console.log('Fetched events:', eventsData?.length)
      console.log('Events data:', eventsData)

      // Fetch attendance records for all events
      const { data: attendanceData, error: attendanceError } = await supabase
        .from('sevadal_attendance_view')
        .select('*')
        .gte('event_date', range.start)
        .lte('event_date', range.end)
        .returns<AttendanceViewRecord[]>()

      if (attendanceError) {
        console.error('Error fetching attendance:', attendanceError)
        throw new Error('Failed to fetch attendance records')
      }

      console.log('Fetched attendance records:', attendanceData?.length)
      console.log('Attendance data:', attendanceData)

      // Initialize member attendance map
      const memberAttendance = new Map<string, MemberAttendance>()

      // Initialize all members with empty attendance
      membersData.forEach(member => {
        if (typeof member.id === 'string') {
          memberAttendance.set(member.id, {
            member_id: member.id,
            full_name: member.full_name,
            gender: member.gender,
            designation: member.designation || undefined,
            group_local: member.group_local || undefined,
            date_of_admission: member.date_of_admission || undefined,
            date_of_belt_badges: member.date_of_belt_badges || undefined,
            date_of_enrollment: member.date_of_enrollment || undefined,
            stats: {
              present: 0,
              presentOnVardi: 0,
              absent: 0,
              totalEvents: eventsData.length,
              percentage: 0
            },
            attendance: {}
          })
        }
      })

      // Process attendance records
      if (attendanceData) {
        attendanceData.forEach(record => {
          if (typeof record.member_id === 'string') {
            const member = memberAttendance.get(record.member_id)
            if (member) {
              // Update attendance record
              member.attendance[record.event_id] = {
                date: record.event_date,
                time: record.attendance_time || undefined,
                status: record.status,
                remarks: undefined
              }

              // Update statistics
              if (record.status === 'Present') {
                member.stats.present++
              } else if (record.status === 'Present on Vardi') {
                member.stats.presentOnVardi++
              } else if (record.status === 'Absent') {
                member.stats.absent++
              }
            }
          }
        })
      }

      // Calculate attendance percentages and mark absent for events without records
      const totalEvents = eventsData.length
      memberAttendance.forEach(member => {
        // For each event, if no attendance record exists, mark as absent
        eventsData.forEach(event => {
          if (!member.attendance[event.event_id]) {
            member.attendance[event.event_id] = {
              date: event.event_date,
              status: 'Absent'
            }
            member.stats.absent++
          }
        })

        // Calculate percentage
        const totalPresent = member.stats.present + member.stats.presentOnVardi
        member.stats.percentage = totalEvents > 0 ? (totalPresent / totalEvents) * 100 : 0
      })

      // Convert map to array and sort by name
      const sortedMembers = Array.from(memberAttendance.values()).sort((a, b) => 
        a.full_name.localeCompare(b.full_name)
      )

      // Update store state
      members.value = sortedMembers
      events.value = eventsData

      // Update date range
      dateRange.value = range

      console.log('Final members count:', members.value.length)
      console.log('Final members data:', members.value)
      console.log('Final events count:', events.value.length)

      return {
        members: members.value,
        events: events.value
      }
    } catch (err) {
      console.error('Error in fetchAttendance:', err)
      throw err
    }
  }

  // Update date range based on filter type
  const updateDateRange = (
    type: 'monthly' | 'quarterly' | 'semi-annual' | 'annual' | 'custom',
    customRange?: DateRange,
    selectedQuarter?: number,
    selectedYear?: number
  ) => {
    // Update filter type first
    filterType.value = type
    
    // Update date range based on filter type
    if (type === 'custom' && customRange) {
      // For custom range, use the provided dates
      dateRange.value = {
        start: customRange.start,
        end: customRange.end
      }
    } else if (type === 'monthly' && customRange) {
      // For monthly filter with custom range (from handleMonthYearChange), use the provided dates
      dateRange.value = {
        start: customRange.start,
        end: customRange.end
      }
    } else {
      // For other predefined filters, get the range from dateUtils with selected parameters
      const newRange = getDateRangeForFilter(type, selectedQuarter, selectedYear)
      dateRange.value = {
        start: newRange.start,
        end: newRange.end
      }
    }
    
    console.log('Updated date range:', {
      filterType: type,
      dateRange: dateRange.value,
      selectedQuarter,
      selectedYear,
      isCustomRange: !!customRange
    })
  }

  // Load report data
  const loadReport = async (
    type: 'monthly' | 'quarterly' | 'semi-annual' | 'annual' | 'custom',
    customRange?: DateRange,
    selectedQuarter?: number,
    selectedYear?: number
  ) => {
    try {
      // Update date range and filter type with selected parameters
      updateDateRange(type, customRange, selectedQuarter, selectedYear)
      
      // Fetch data with updated range
      await fetchEvents(dateRange.value)
      await fetchAttendance(dateRange.value)
      
      console.log('Report loaded with:', {
        filterType: filterType.value,
        dateRange: dateRange.value,
        selectedQuarter,
        selectedYear,
        eventsCount: events.value.length,
        membersCount: members.value.length,
        isCustomRange: !!customRange
      })
    } catch (err) {
      console.error('Error loading report:', err)
      throw err
    }
  }

  // Export to CSV
  const exportToCSV = () => {
    try {
      // Group members by gender
      const maleMembers = members.value.filter(m => m.gender.toLowerCase() === 'male')
      const femaleMembers = members.value.filter(m => m.gender.toLowerCase() === 'female')

      // Create CSV content
      const headers = ['Member Name', 'Gender', 'Present', 'Present on Vardi', 'Absent', 'Total Events', 'Attendance %']
      const rows: string[] = []

      // Add male members
      if (maleMembers.length > 0) {
        rows.push('Male Members')
        rows.push(headers.join(','))
        maleMembers.forEach(member => {
          rows.push([
            member.full_name,
            member.gender,
            member.stats.present,
            member.stats.presentOnVardi,
            member.stats.absent,
            member.stats.totalEvents,
            member.stats.percentage.toFixed(2)
          ].join(','))
        })
        rows.push('') // Add empty line for separation
      }

      // Add female members
      if (femaleMembers.length > 0) {
        rows.push('Female Members')
        rows.push(headers.join(','))
        femaleMembers.forEach(member => {
          rows.push([
        member.full_name,
        member.gender,
        member.stats.present,
            member.stats.presentOnVardi,
        member.stats.absent,
        member.stats.totalEvents,
        member.stats.percentage.toFixed(2)
      ].join(','))
        })
      }

      // Create and download CSV
      const csvContent = rows.join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `attendance_report_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    } catch (err) {
      console.error('Error exporting to CSV:', err)
      throw new Error('Failed to export CSV report')
    }
  }

  // Helper function to calculate average attendance
  const calculateAverageAttendance = (members: MemberAttendance[]): number => {
    if (!members.length) return 0
    const totalPercentage = members.reduce((sum, member) => sum + member.stats.percentage, 0)
    return totalPercentage / members.length
  }

  // Export to PDF
  const exportToPDF = async () => {
    try {
      // Get current filter and date range
      const currentFilter = filterType.value
      const currentDateRange = dateRange.value

      // Check if we have data
      if (!members.value.length || !events.value.length) {
        throw new Error('No attendance data available for the selected date range')
      }

      // Get unit details
      const { data: unitData, error: unitError } = await supabase
        .from('units')
        .select('number, name')
        .single()

      if (unitError) {
        console.error('Error fetching unit details:', unitError)
      }

      // Get Sanchalak details
      const { data: sanchalakData, error: sanchalakError } = await supabase
        .from('sevadal_members')
        .select('full_name')
        .eq('designation', 'Sanchalak')
        .single()

      if (sanchalakError) {
        console.error('Error fetching Sanchalak details:', sanchalakError)
      }

      // Initialize PDF document
      const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
      })

      // Set font styles
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(16)

      // Add title with unit details
      const unitInfo = unitData ? `Unit ${unitData.number} ${unitData.name}` : ''
      doc.text('Sevadal Attendance Report', 140, 20, { align: 'center' })
      doc.setFontSize(12)
      doc.text(unitInfo, 140, 25, { align: 'center' })

      // Format dates using the actual date range
      const startDate = new Date(currentDateRange.start)
      const endDate = new Date(currentDateRange.end)
      const formattedStartDate = formatDateIST(startDate)
      const formattedEndDate = formatDateIST(endDate)

      // Add period text with filter type
      const periodText = currentFilter === 'custom' 
        ? `Period: ${formattedStartDate} to ${formattedEndDate}`
        : `${currentFilter.charAt(0).toUpperCase() + currentFilter.slice(1)} Report (${formattedStartDate} to ${formattedEndDate})`
      
      doc.text(periodText, 140, 30, { align: 'center' })

      // Sort events by date first
      const sortedEvents = [...events.value].sort((a, b) => 
        new Date(a.event_date).getTime() - new Date(b.event_date).getTime()
      )

      // Common table settings
      const tableSettings = {
        theme: 'grid' as const,
        headStyles: { 
          fillColor: [41, 128, 185] as [number, number, number],
          textColor: 255 
        },
        styles: { 
          fontSize: 9, 
          cellPadding: 3,
          overflow: 'linebreak' as const,
          cellWidth: 'wrap' as const
        },
        margin: { left: 20, right: 20 },
        tableWidth: 'auto' as const
      }

      // Section 1: Attendance Summary
      doc.setFontSize(14)
      doc.text('Attendance Summary', 20, 45)

      // Use existing data from the store
      const maleMembers = members.value.filter(m => m.gender.toLowerCase() === 'male')
      const femaleMembers = members.value.filter(m => m.gender.toLowerCase() === 'female')
      const totalMembers = members.value.length

      // Calculate totals using existing data
      const malePresent = maleMembers.reduce((sum, m) => sum + m.stats.present, 0)
      const malePresentOnVardi = maleMembers.reduce((sum, m) => sum + m.stats.presentOnVardi, 0)
      const maleAbsent = maleMembers.reduce((sum, m) => sum + m.stats.absent, 0)
      const maleAttendance = calculateAverageAttendance(maleMembers)

      const femalePresent = femaleMembers.reduce((sum, m) => sum + m.stats.present, 0)
      const femalePresentOnVardi = femaleMembers.reduce((sum, m) => sum + m.stats.presentOnVardi, 0)
      const femaleAbsent = femaleMembers.reduce((sum, m) => sum + m.stats.absent, 0)
      const femaleAttendance = calculateAverageAttendance(femaleMembers)

      const totalPresent = malePresent + femalePresent
      const totalPresentOnVardi = malePresentOnVardi + femalePresentOnVardi
      const totalAbsent = maleAbsent + femaleAbsent
      const totalAttendance = ((totalPresent + totalPresentOnVardi) / (totalMembers * events.value.length)) * 100

      // Create summary table with reordered columns
      autoTable(doc, {
        ...tableSettings,
        startY: 50,
        head: [['Category', 'Present on Vardi', 'Present', 'Absent', 'Total Members', 'Attendance %']],
        body: [
          ['Male Members', malePresentOnVardi, malePresent, maleAbsent, maleMembers.length, `${maleAttendance.toFixed(1)}%`],
          ['Female Members', femalePresentOnVardi, femalePresent, femaleAbsent, femaleMembers.length, `${femaleAttendance.toFixed(1)}%`],
          ['Total', totalPresentOnVardi, totalPresent, totalAbsent, totalMembers, `${totalAttendance.toFixed(1)}%`]
        ]
      })

      // Section 2: Member-wise Attendance (Gender Separated)
      const memberTableY = (doc as any).lastAutoTable.finalY + 15
      doc.setFontSize(14)
      doc.text('Member-wise Attendance', 20, memberTableY)

      // Male Members Table using existing data
      doc.setFontSize(12)
      doc.text('Male Members', 20, memberTableY + 10)
      autoTable(doc, {
        ...tableSettings,
        startY: memberTableY + 15,
        head: [['Member Name', ...sortedEvents.map((e: Event) => formatDateIST(new Date(e.event_date))), 'Attendance %']],
        body: maleMembers.map(member => {
          const row = [member.full_name]
          sortedEvents.forEach(event => {
            const status = member.attendance[event.event_id]?.status
            if (status === 'Present') row.push('P')
            else if (status === 'Present on Vardi') row.push('PV')
            else row.push('A')
          })
          // Add attendance percentage to the end of the row
          row.push(`${member.stats.percentage.toFixed(1)}%`)
          return row
        }),
        columnStyles: {
          0: { cellWidth: 40 }, // Member name column
          [sortedEvents.length + 1]: { cellWidth: 25, halign: 'center' } // Attendance % column
        }
      })

      // Female Members Table using existing data
      const femaleTableY = (doc as any).lastAutoTable.finalY + 10
      doc.setFontSize(12)
      doc.text('Female Members', 20, femaleTableY)
      autoTable(doc, {
        ...tableSettings,
        startY: femaleTableY + 5,
        head: [['Member Name', ...sortedEvents.map((e: Event) => formatDateIST(new Date(e.event_date))), 'Attendance %']],
        body: femaleMembers.map(member => {
          const row = [member.full_name]
          sortedEvents.forEach(event => {
            const status = member.attendance[event.event_id]?.status
            if (status === 'Present') row.push('P')
            else if (status === 'Present on Vardi') row.push('PV')
            else row.push('A')
          })
          // Add attendance percentage to the end of the row
          row.push(`${member.stats.percentage.toFixed(1)}%`)
          return row
        }),
        columnStyles: {
          0: { cellWidth: 40 }, // Member name column
          [sortedEvents.length + 1]: { cellWidth: 25, halign: 'center' } // Attendance % column
        }
      })

      // Add Events Details Section before Sanchalak
      const eventsSectionY = (doc as any).lastAutoTable.finalY + 15
      doc.setFontSize(14)
      doc.text('Events Details', 20, eventsSectionY)

      // Create events details table with just event information
      const eventDetailsData = sortedEvents.map(event => [
        formatDateIST(new Date(event.event_date)),
        event.event_name,
        event.location || 'N/A',
        event.remarks || 'N/A'
      ])

      autoTable(doc, {
        ...tableSettings,
        startY: eventsSectionY + 5,
        head: [['Date', 'Event Name', 'Location', 'Remarks']],
        body: eventDetailsData,
        columnStyles: {
          0: { cellWidth: 25 }, // Date
          1: { cellWidth: 'auto' }, // Event Name - auto width
          2: { cellWidth: 'auto' }, // Location - auto width
          3: { cellWidth: 'auto' }  // Remarks - auto width
        }
      })

      // Add footer with Sanchalak details and legend after events table
      const footerY = (doc as any).lastAutoTable.finalY + 15
      doc.setFontSize(10)
      doc.text(`Sanchalak: ${sanchalakData?.full_name || 'Not Available'}`, 20, footerY)
      
      // Add legend after Sanchalak name
      doc.setFontSize(9)
      doc.text('Abbreviation:', 20, footerY + 7)
      doc.text('P = Present, PV = Present on Vardi, A = Absent', 20, footerY + 12)

      // Generate filename with actual date range
      const filename = `sevadal_attendance_report_${formattedStartDate.replace(/\//g, '-')}_to_${formattedEndDate.replace(/\//g, '-')}.pdf`

      // Save the PDF
      doc.save(filename)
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
    filterType,
    dateRange,
    fetchEvents,
    fetchAttendance,
    updateDateRange,
    loadReport,
    exportToCSV,
    exportToPDF
  }
}) 