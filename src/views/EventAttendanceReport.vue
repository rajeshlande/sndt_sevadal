<template>
  <v-container fluid class="pa-4">
    <!-- Page Header -->
    <v-row>
      <v-col cols="12">
        <v-card>
          <v-card-title class="d-flex flex-column gap-4">
            <div class="text-h5">Event Attendance Report</div>
            <div class="d-flex align-center">
              <v-select
                v-model="selectedEvent"
                :items="events"
                item-title="displayName"
                item-value="event_id"
                return-object
                label="Select Event"
                variant="outlined"
                density="compact"
                class="event-select"
                @update:model-value="handleEventSelection"
              ></v-select>
              <v-spacer></v-spacer>
            </div>
          </v-card-title>
        </v-card>
      </v-col>
    </v-row>

    <!-- Loading State -->
    <v-row v-if="loading">
      <v-col cols="12" class="text-center">
        <v-progress-circular indeterminate color="primary"></v-progress-circular>
      </v-col>
    </v-row>

    <!-- Event Summary -->
    <v-row v-if="selectedEvent && !loading">
      <v-col cols="12">
        <v-card>
          <v-card-title class="text-h6">Event Summary</v-card-title>
          <v-card-text>
            <v-row>
              <v-col cols="12" md="4">
                <div class="text-subtitle-1 mb-2">Event Details</div>
                <div class="text-body-1">{{ selectedEvent.event_name }}</div>
                <div class="text-body-2 text-medium-emphasis">
                  {{ formatDate(selectedEvent.event_date) }}
                </div>
                <div class="text-body-2 text-medium-emphasis">
                  {{ selectedEvent.location }}
                </div>
              </v-col>
              <v-col cols="12" md="8">
                <v-row>
                  <v-col cols="6" sm="3">
                    <v-card variant="outlined" class="text-center pa-2">
                      <div class="text-h6">{{ summary.totalPresent }}</div>
                      <div class="text-caption">Total Present</div>
                    </v-card>
                  </v-col>
                  <v-col cols="6" sm="3">
                    <v-card variant="outlined" class="text-center pa-2">
                      <div class="text-h6">{{ summary.malePresent }}</div>
                      <div class="text-caption">Male Present</div>
                    </v-card>
                  </v-col>
                  <v-col cols="6" sm="3">
                    <v-card variant="outlined" class="text-center pa-2">
                      <div class="text-h6">{{ summary.femalePresent }}</div>
                      <div class="text-caption">Female Present</div>
                    </v-card>
                  </v-col>
                  <v-col cols="6" sm="3">
                    <v-card variant="outlined" class="text-center pa-2">
                      <div class="text-h6">{{ summary.totalMembers }}</div>
                      <div class="text-caption">Total Members</div>
                    </v-card>
                  </v-col>
                </v-row>
                <v-row class="mt-4">
                  <v-col cols="12">
                    <div class="d-flex align-center mb-2">
                      <span class="text-subtitle-2 me-2">Overall Attendance</span>
                      <v-chip
                        :color="getAttendanceRateColor(summary.overallAttendanceRate)"
                        size="small"
                      >
                        {{ summary.overallAttendanceRate.toFixed(1) }}%
                      </v-chip>
                    </div>
                    <v-progress-linear
                      :model-value="summary.overallAttendanceRate"
                      :color="getAttendanceRateColor(summary.overallAttendanceRate)"
                      height="8"
                      rounded
                    ></v-progress-linear>
                  </v-col>
                </v-row>
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Unit-wise Attendance Table -->
    <v-row v-if="selectedEvent && !loading">
      <v-col cols="12">
        <v-card>
          <v-card-title class="text-h6">Unit-wise Attendance</v-card-title>
          <v-card-text>
            <v-data-table
              :headers="unitHeaders"
              :items="unitAttendance"
              :loading="loading"
              class="elevation-1"
              :mobile-breakpoint="600"
              :items-per-page="10"
              :sort-by="[{ key: 'attendanceRate', order: 'desc' }]"
            >
              <template v-slot:item.attendanceRate="{ item }">
                <div class="d-flex align-center">
                  <span class="me-2">{{ item.attendanceRate.toFixed(1) }}%</span>
                  <v-progress-linear
                    :model-value="item.attendanceRate"
                    :color="getAttendanceRateColor(item.attendanceRate)"
                    height="8"
                    rounded
                    style="width: 100px"
                  ></v-progress-linear>
                </div>
              </template>
            </v-data-table>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Member-level Attendance Table -->
    <v-row v-if="selectedEvent && !loading">
      <v-col cols="12">
        <v-card>
          <v-card-title class="text-h6">Member Attendance Details</v-card-title>
          <v-card-text>
            <v-data-table
              :headers="memberHeaders"
              :items="memberAttendance"
              :loading="loading"
              class="elevation-1"
              :mobile-breakpoint="600"
              :items-per-page="10"
              :sort-by="[{ key: 'unit_name', order: 'asc' }]"
            >
              <template v-slot:item.attendance_status="{ item }">
                <v-chip
                  :color="getStatusColor(item.attendance_status)"
                  size="small"
                >
                  {{ item.attendance_status }}
                </v-chip>
              </template>
              <template v-slot:item.attendance_time="{ item }">
                {{ item.attendance_time ? formatTime(item.attendance_time) : '-' }}
              </template>
            </v-data-table>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Export Button -->
    <v-row v-if="selectedEvent && !loading">
      <v-col cols="12" class="d-flex justify-end">
        <v-btn
          color="primary"
          prepend-icon="mdi-file-pdf-box"
          @click="exportToPDF"
          :loading="exporting"
          size="large"
          class="mt-4"
        >
          Export as PDF
        </v-btn>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { supabase } from '@/lib/supabase'
import { format } from 'date-fns'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

// Types
interface Event {
  event_id: string
  event_name: string
  event_date: string
  location: string
  displayName?: string
}

interface Unit {
  unit_id: string
  unit_name: string
}

interface Member {
  id: string
  full_name: string
  gender: 'male' | 'female'
  unit_id: string
  unit_number: number
  unit_name: string
  attendance_status: string
  attendance_time: string | null
}

interface Attendance {
  member_id: string
  attendance_status: 'Present' | 'Present on Vardi' | 'Absent'
  attendance_time: string
}

interface UnitAttendance {
  unit_id: string
  unit_number: number
  unit_name: string
  totalMembers: number
  presentMembers: number
  malePresent: number
  femalePresent: number
  attendanceRate: number
}

interface AttendanceSummary {
  totalPresent: number
  malePresent: number
  femalePresent: number
  totalMembers: number
  overallAttendanceRate: number
}

// Database types
interface DatabaseEvent {
  event_id: string
  event_name: string
  event_date: string
  location: string | null
}

interface DatabaseMember {
  id: string
  full_name: string
  gender: string
  unit_id: string
  units: {
    number: number
    name: string
  } | null
}

interface DatabaseAttendance {
  member_id: string
  attendance_status: 'Present' | 'Present on Vardi' | 'Absent'
  attendance_time: string | null
}

// State
const loading = ref(false)
const events = ref<Event[]>([])
const selectedEvent = ref<Event | null>(null)
const unitAttendance = ref<UnitAttendance[]>([])
const memberAttendance = ref<(Member & { attendance_status: string; attendance_time: string | null })[]>([])
const summary = ref<AttendanceSummary>({
  totalPresent: 0,
  malePresent: 0,
  femalePresent: 0,
  totalMembers: 0,
  overallAttendanceRate: 0
})
const exporting = ref(false)

// Get route for query parameters
const route = useRoute()

// Table Headers
const unitHeaders = [
  { title: 'Unit Number', key: 'unit_number' },
  { title: 'Unit Name', key: 'unit_name' },
  { title: 'Total Members', key: 'totalMembers' },
  { title: 'Present Members', key: 'presentMembers' },
  { title: 'Male Present', key: 'malePresent' },
  { title: 'Female Present', key: 'femalePresent' },
  { title: 'Attendance %', key: 'attendanceRate' }
]

const memberHeaders = [
  { title: 'Member Name', key: 'full_name' },
  { title: 'Gender', key: 'gender' },
  { title: 'Unit', key: 'unit_name' },
  { title: 'Status', key: 'attendance_status' },
  { title: 'Time', key: 'attendance_time' }
]

// Methods
const formatDate = (date: string) => {
  try {
    const parsedDate = new Date(date)
    if (isNaN(parsedDate.getTime())) {
      return 'Invalid Date'
    }
    return format(parsedDate, 'MMMM d, yyyy')
  } catch (error) {
    console.error('Error formatting date:', error)
    return 'Invalid Date'
  }
}

const getAttendanceRateColor = (rate: number) => {
  if (rate >= 75) return 'success'
  if (rate >= 50) return 'warning'
  return 'error'
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'Present':
    case 'Present on Vardi':
      return 'success'
    case 'Absent':
      return 'error'
    default:
      return 'grey'
  }
}

const formatTime = (time: string) => {
  try {
    const [hours, minutes] = time.split(':')
    const date = new Date()
    date.setHours(parseInt(hours, 10))
    date.setMinutes(parseInt(minutes, 10))
    return format(date, 'hh:mm a')
  } catch (error) {
    console.error('Error formatting time:', error)
    return time
  }
}

const handleEventSelection = (event: Event | null) => {
  if (!event) {
    console.warn('No event selected')
    return
  }
  
  selectedEvent.value = event
  fetchEventAttendance()
}

const fetchEvents = async () => {
  try {
    loading.value = true
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .lte('event_date', new Date().toISOString().split('T')[0])
      .order('event_date', { ascending: false })

    if (error) throw error
    
    // Format events for display with error handling
    events.value = ((data || []) as unknown as DatabaseEvent[]).map(event => {
      const eventData: Event = {
        event_id: event.event_id,
        event_name: event.event_name,
        event_date: event.event_date,
        location: event.location || ''
      }
      
      try {
        const parsedDate = new Date(event.event_date)
        if (isNaN(parsedDate.getTime())) {
          eventData.displayName = `${event.event_name} | Invalid Date | ${event.location || ''}`
        } else {
          eventData.displayName = `${event.event_name} | ${format(parsedDate, 'dd-MMM-yyyy')} | ${event.location || ''}`
        }
      } catch (error) {
        console.error('Error formatting event date:', error)
        eventData.displayName = `${event.event_name} | Invalid Date | ${event.location || ''}`
      }
      
      return eventData
    })

    // Check for event_id in query parameters
    const eventIdFromQuery = route.query.event_id as string
    if (eventIdFromQuery) {
      console.log('Found event_id in query params:', eventIdFromQuery)
      const eventFromQuery = events.value.find(e => e.event_id === eventIdFromQuery)
      if (eventFromQuery) {
        console.log('Found matching event:', eventFromQuery)
        selectedEvent.value = eventFromQuery
        fetchEventAttendance()
        return
      } else {
        console.warn('No event found for event_id:', eventIdFromQuery)
      }
    }

    // If no event_id in query or event not found, select the most recent event
    if (events.value.length > 0) {
      console.log('Selecting most recent event:', events.value[0])
      selectedEvent.value = events.value[0]
      fetchEventAttendance()
    }
  } catch (error) {
    console.error('Error fetching events:', error)
  } finally {
    loading.value = false
  }
}

const fetchEventAttendance = async () => {
  if (!selectedEvent.value?.event_id) {
    console.warn('No event selected or invalid event ID')
    return
  }

  try {
    loading.value = true
    console.log('Fetching attendance for event:', selectedEvent.value.event_id)

    // Fetch all members with their units
    const { data: members, error: membersError } = await supabase
      .from('sevadal_members')
      .select(`
        id,
        full_name,
        gender,
        unit_id,
        units:unit_id (
          number,
          name
        )
      `)
      .eq('status', 'Active')

    if (membersError) {
      console.error('Error fetching members:', membersError)
      throw membersError
    }

    // Fetch attendance for the selected event
    const { data: attendance, error: attendanceError } = await supabase
      .from('sevadal_attendance')
      .select('*')
      .eq('event_id', selectedEvent.value.event_id)

    if (attendanceError) {
      console.error('Error fetching attendance:', attendanceError)
      throw attendanceError
    }

    if (!members || !attendance) {
      console.warn('No data returned from database')
      return
    }

    // Process attendance data with proper type casting
    const memberAttendanceData = ((members || []) as unknown as DatabaseMember[]).map(member => {
      const memberAttendance = ((attendance || []) as unknown as DatabaseAttendance[]).find(a => a.member_id === member.id)
      return {
        id: member.id,
        full_name: member.full_name,
        gender: member.gender as 'male' | 'female',
        unit_id: member.unit_id,
        unit_number: member.units?.number || 0,
        unit_name: member.units?.name || 'Unknown',
        attendance_status: memberAttendance?.attendance_status || 'Absent',
        attendance_time: memberAttendance?.attendance_time || null
      }
    })

    // Calculate unit-wise attendance
    const unitMap = new Map<string, UnitAttendance>()
    
    memberAttendanceData.forEach(member => {
      const unitId = member.unit_id
      if (!unitMap.has(unitId)) {
        unitMap.set(unitId, {
          unit_id: unitId,
          unit_number: member.unit_number,
          unit_name: member.unit_name,
          totalMembers: 0,
          presentMembers: 0,
          malePresent: 0,
          femalePresent: 0,
          attendanceRate: 0
        })
      }

      const unit = unitMap.get(unitId)!
      unit.totalMembers++
      
      if (member.attendance_status === 'Present' || member.attendance_status === 'Present on Vardi') {
        unit.presentMembers++
        if (member.gender === 'male') {
          unit.malePresent++
        } else if (member.gender === 'female') {
          unit.femalePresent++
        }
      }
    })

    // Calculate attendance rates
    unitMap.forEach(unit => {
      unit.attendanceRate = (unit.presentMembers / unit.totalMembers) * 100
    })

    // Calculate overall summary
    const totalPresent = memberAttendanceData.filter(m => 
      m.attendance_status === 'Present' || m.attendance_status === 'Present on Vardi'
    ).length

    const malePresent = memberAttendanceData.filter(m => 
      (m.attendance_status === 'Present' || m.attendance_status === 'Present on Vardi') &&
      m.gender === 'male'
    ).length

    const femalePresent = memberAttendanceData.filter(m => 
      (m.attendance_status === 'Present' || m.attendance_status === 'Present on Vardi') &&
      m.gender === 'female'
    ).length

    // Update state
    memberAttendance.value = memberAttendanceData
    unitAttendance.value = Array.from(unitMap.values())
    summary.value = {
      totalPresent,
      malePresent,
      femalePresent,
      totalMembers: memberAttendanceData.length,
      overallAttendanceRate: (totalPresent / memberAttendanceData.length) * 100
    }

  } catch (error) {
    console.error('Error fetching event attendance:', error)
    // Reset state on error
    memberAttendance.value = []
    unitAttendance.value = []
    summary.value = {
      totalPresent: 0,
      malePresent: 0,
      femalePresent: 0,
      totalMembers: 0,
      overallAttendanceRate: 0
    }
  } finally {
    loading.value = false
  }
}

const exportToPDF = async () => {
  if (!selectedEvent.value) return

  try {
    exporting.value = true

    // Create PDF document
    const doc = new jsPDF()
    const pageWidth = doc.internal.pageSize.getWidth()
    const margin = 20
    let yPos = 20

    // Add header
    doc.setFontSize(20)
    doc.text('Event Attendance Report', margin, yPos)
    yPos += 10

    // Add event details using existing data
    doc.setFontSize(12)
    doc.text(`Event: ${selectedEvent.value.event_name}`, margin, yPos)
    yPos += 7
    doc.text(`Date: ${formatDate(selectedEvent.value.event_date)}`, margin, yPos)
    yPos += 7
    doc.text(`Location: ${selectedEvent.value.location || 'Not specified'}`, margin, yPos)
    yPos += 15

    // Add summary section using existing data
    doc.setFontSize(14)
    doc.text('Attendance Summary', margin, yPos)
    yPos += 10

    // Calculate gender-wise statistics using existing data
    const maleMembers = memberAttendance.value.filter(m => m.gender === 'male')
    const femaleMembers = memberAttendance.value.filter(m => m.gender === 'female')
    
    const malePresent = maleMembers.filter(m => m.attendance_status === 'Present' || m.attendance_status === 'Present on Vardi').length
    const femalePresent = femaleMembers.filter(m => m.attendance_status === 'Present' || m.attendance_status === 'Present on Vardi').length
    
    const maleAbsent = maleMembers.length - malePresent
    const femaleAbsent = femaleMembers.length - femalePresent

    const summaryData = [
      ['Category', 'Total', 'Present', 'Absent', 'Attendance %'],
      ['Male Members', maleMembers.length, malePresent, maleAbsent, `${((malePresent / maleMembers.length) * 100).toFixed(1)}%`],
      ['Female Members', femaleMembers.length, femalePresent, femaleAbsent, `${((femalePresent / femaleMembers.length) * 100).toFixed(1)}%`],
      ['Total', memberAttendance.value.length, summary.value.totalPresent, memberAttendance.value.length - summary.value.totalPresent, `${summary.value.overallAttendanceRate.toFixed(1)}%`]
    ]

    autoTable(doc, {
      startY: yPos,
      head: [summaryData[0]],
      body: summaryData.slice(1),
      theme: 'grid',
      headStyles: { fillColor: [66, 66, 66] },
      margin: { left: margin }
    })

    yPos = (doc as any).lastAutoTable.finalY + 15

    // Add unit-wise attendance table using existing data
    doc.setFontSize(14)
    doc.text('Unit-wise Attendance', margin, yPos)
    yPos += 10

    const unitData = unitAttendance.value.map(unit => [
      unit.unit_number.toString(),
      unit.unit_name,
      unit.totalMembers.toString(),
      unit.presentMembers.toString(),
      unit.malePresent.toString(),
      unit.femalePresent.toString(),
      `${unit.attendanceRate.toFixed(1)}%`
    ])

    autoTable(doc, {
      startY: yPos,
      head: [['Unit Number', 'Unit Name', 'Total', 'Present', 'Male', 'Female', 'Attendance %']],
      body: unitData,
      theme: 'grid',
      headStyles: { fillColor: [66, 66, 66] },
      margin: { left: margin }
    })

    yPos = (doc as any).lastAutoTable.finalY + 15

    // Add Male Members Attendance using existing data
    if (maleMembers.length > 0) {
      doc.setFontSize(14)
      doc.text('Male Members Attendance', margin, yPos)
      yPos += 10

      const maleData = maleMembers.map(member => [
        member.full_name,
        member.unit_name,
        member.attendance_status,
        member.attendance_time ? formatTime(member.attendance_time) : '-'
      ])

      autoTable(doc, {
        startY: yPos,
        head: [['Name', 'Unit', 'Status', 'Time']],
        body: maleData,
        theme: 'grid',
        headStyles: { fillColor: [66, 66, 66] },
        margin: { left: margin }
      })

      yPos = (doc as any).lastAutoTable.finalY + 15
    }

    // Add Female Members Attendance using existing data
    if (femaleMembers.length > 0) {
      doc.setFontSize(14)
      doc.text('Female Members Attendance', margin, yPos)
      yPos += 10

      const femaleData = femaleMembers.map(member => [
        member.full_name,
        member.unit_name,
        member.attendance_status,
        member.attendance_time ? formatTime(member.attendance_time) : '-'
      ])

      autoTable(doc, {
        startY: yPos,
        head: [['Name', 'Unit', 'Status', 'Time']],
        body: femaleData,
        theme: 'grid',
        headStyles: { fillColor: [66, 66, 66] },
        margin: { left: margin }
      })
    }

    // Save the PDF with event name and date
    const eventName = selectedEvent.value.event_name.replace(/[^a-z0-9]/gi, '_').toLowerCase()
    doc.save(`attendance-report-${eventName}-${format(new Date(), 'yyyy-MM-dd')}.pdf`)

  } catch (error) {
    console.error('Error generating PDF:', error)
  } finally {
    exporting.value = false
  }
}

// Lifecycle
onMounted(() => {
  fetchEvents()
})
</script>

<style scoped>
.event-select {
  width: 100%;
  max-width: 400px;
}

.v-card {
  margin-bottom: 24px;
}

@media (max-width: 600px) {
  .event-select {
    max-width: 100%;
  }
  
  .v-card-title {
    padding: 16px;
  }
  
  .v-card-text {
    padding: 16px;
  }

  .v-card-title .d-flex {
    width: 100%;
  }
}
</style> 