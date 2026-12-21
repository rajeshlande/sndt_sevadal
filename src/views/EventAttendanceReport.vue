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
                density="comfortable"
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
                        {{ (summary.overallAttendanceRate || 0).toFixed(1) }}%
                      </v-chip>
                    </div>
                    <v-progress-linear
                      :model-value="summary.overallAttendanceRate || 0"
                      :color="getAttendanceRateColor(summary.overallAttendanceRate || 0)"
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
             no-data-text="Nothing here yet — change filters or add data">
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
             no-data-text="Nothing here yet — change filters or add data">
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

import { logger } from '@/utils/logger'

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

// RPC Response Types
interface EventAttendanceRPCResult {
  event: {
    event_id: string
    event_name: string
    event_date: string
    location: string
    category: string | null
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
    designation: string
    group_local: string
    unit_id: string
    unit_number: number
    unit_name: string
    attendance_status: string
    attendance_time: string | null
    remarks: string | null
  }>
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
  { title: 'Designation', key: 'designation' },
  { title: 'Group', key: 'group_local' },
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
    logger.error('Error formatting date:', error)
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
    logger.error('Error formatting time:', error)
    return time
  }
}

const handleEventSelection = (event: Event | null) => {
  if (!event) {
    logger.warn('No event selected')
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
      .neq('category', 'Morning Satsang')
      .not('event_name', 'ilike', '%morning satsang%')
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
        logger.error('Error formatting event date:', error)
        eventData.displayName = `${event.event_name} | Invalid Date | ${event.location || ''}`
      }
      
      return eventData
    })

    // Check for event_id in query parameters
    const eventIdFromQuery = route.query.event_id as string
    if (eventIdFromQuery) {
      logger.log('Found event_id in query params:', eventIdFromQuery)
      const eventFromQuery = events.value.find(e => e.event_id === eventIdFromQuery)
      if (eventFromQuery) {
        logger.log('Found matching event:', eventFromQuery)
        selectedEvent.value = eventFromQuery
        fetchEventAttendance()
        return
      } else {
        logger.warn('No event found for event_id:', eventIdFromQuery)
      }
    }

    // If no event_id in query or event not found, select the most recent event
    if (events.value.length > 0) {
      logger.log('Selecting most recent event:', events.value[0])
      selectedEvent.value = events.value[0]
      fetchEventAttendance()
    }
  } catch (error) {
    logger.error('Error fetching events:', error)
  } finally {
    loading.value = false
  }
}

const fetchEventAttendance = async () => {
  if (!selectedEvent.value?.event_id) {
    logger.warn('No event selected or invalid event ID')
    return
  }

  try {
    loading.value = true
    logger.log('Fetching attendance for event via RPC:', selectedEvent.value.event_id)

    // Single RPC call instead of multiple queries
    const { data, error: rpcError } = await supabase.rpc('get_event_attendance_data', {
      p_event_id: selectedEvent.value.event_id,
      p_gender_filter: null // Can be 'male' or 'female' for filtered reports
    })

    if (rpcError) {
      logger.error('Error calling get_event_attendance_data RPC:', rpcError)
      throw rpcError
    }

    if (!data) {
      logger.warn('No data returned from RPC')
      return
    }

    logger.log('Received event attendance data from RPC')

    // Process the RPC result
    const result = data as EventAttendanceRPCResult

    // Update event info if available
    if (result.event && selectedEvent.value) {
      selectedEvent.value = {
        ...selectedEvent.value,
        event_name: result.event.event_name,
        event_date: result.event.event_date,
        location: result.event.location
      }
    }

    // Map summary from RPC response
    summary.value = {
      totalPresent: result.summary.present_count,
      malePresent: result.summary.male_present,
      femalePresent: result.summary.female_present,
      totalMembers: result.summary.total_members,
      overallAttendanceRate: result.summary.attendance_rate
    }

    // Map unit statistics from RPC response
    unitAttendance.value = (result.unit_statistics || []).map(unit => ({
      unit_id: unit.unit_id,
      unit_number: unit.unit_number,
      unit_name: unit.unit_name,
      totalMembers: unit.total_members,
      presentMembers: unit.present_members,
      malePresent: unit.male_present,
      femalePresent: unit.female_present,
      attendanceRate: unit.attendance_rate
    }))

    // Map member attendance from RPC response
    memberAttendance.value = (result.member_attendance || []).map(member => ({
      id: member.id,
      member_id: member.member_id,
      full_name: member.full_name,
      gender: member.gender as 'male' | 'female',
      designation: member.designation,
      group_local: member.group_local,
      unit_id: member.unit_id,
      unit_number: member.unit_number,
      unit_name: member.unit_name,
      attendance_status: member.attendance_status,
      attendance_time: member.attendance_time
    }))

    logger.log('Processed event attendance data:', {
      totalMembers: summary.value.totalMembers,
      totalPresent: summary.value.totalPresent,
      unitsCount: unitAttendance.value.length
    })

  } catch (error) {
    logger.error('Error fetching event attendance:', error)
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

    // Load PDF libraries at action time (keeps them out of the route chunk)
    const { default: jsPDF } = await import('jspdf')
    const { default: autoTable } = await import('jspdf-autotable')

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
    logger.error('Error generating PDF:', error)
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