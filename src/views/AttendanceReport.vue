<template>
  <v-container fluid>
    <v-row>
      <v-col cols="12">
        <h1 class="text-h4 mb-4">Member Attendance Report</h1>
      </v-col>
    </v-row>

    <!-- Filter Section -->
    <v-row>
      <v-col cols="12">
        <v-card>
          <v-card-title>Filter Options</v-card-title>
          <v-card-text>
            <v-row>
              <v-col cols="12" md="3">
                <v-select
                  v-model="selectedFilter"
                  :items="[
                    { title: 'Monthly', value: 'monthly' },
                    { title: 'Quarterly', value: 'quarterly' },
                    { title: 'Semi-Annual', value: 'semi-annual' },
                    { title: 'Annual', value: 'annual' },
                    { title: 'Custom Range', value: 'custom' }
                  ]"
                  label="Date Filter"
                  variant="outlined"
                  @update:model-value="handleFilterChange"
                ></v-select>
              </v-col>

              <!-- Monthly Filter -->
              <v-col v-if="selectedFilter === 'monthly'" cols="12" md="3">
                <v-row>
                  <v-col cols="6">
                    <v-select
                      v-model="selectedMonth"
                      :items="months"
                      label="Month"
                      variant="outlined"
                      @update:model-value="handleMonthYearChange"
                    />
                  </v-col>
                  <v-col cols="6">
                    <v-select
                      v-model="selectedYear"
                      :items="years"
                      label="Year"
                      variant="outlined"
                      @update:model-value="handleMonthYearChange"
                    />
                  </v-col>
                </v-row>
              </v-col>

              <!-- Quarterly Filter -->
              <template v-if="selectedFilter === 'quarterly'">
                <v-col cols="12" md="3">
                  <v-select
                    v-model="selectedQuarter"
                    :items="[
                      { title: 'Q1 (Jan-Mar)', value: 1 },
                      { title: 'Q2 (Apr-Jun)', value: 2 },
                      { title: 'Q3 (Jul-Sep)', value: 3 },
                      { title: 'Q4 (Oct-Dec)', value: 4 }
                    ]"
                    label="Select Quarter"
                    variant="outlined"
                    @update:model-value="handleQuarterChange"
                  ></v-select>
                </v-col>
                <v-col cols="12" md="3">
                  <v-text-field
                    v-model="selectedYear"
                    label="Year"
                    type="number"
                    variant="outlined"
                    @update:model-value="handleQuarterChange"
                  ></v-text-field>
                </v-col>
              </template>

              <!-- Semi-Annual Filter -->
              <template v-if="selectedFilter === 'semi-annual'">
                <v-col cols="12" md="3">
                  <v-select
                    v-model="selectedHalf"
                    :items="[
                      { title: 'H1 (Jan-Jun)', value: 1 },
                      { title: 'H2 (Jul-Dec)', value: 2 }
                    ]"
                    label="Select Half"
                    variant="outlined"
                    @update:model-value="handleHalfYearChange"
                  ></v-select>
                </v-col>
                <v-col cols="12" md="3">
                  <v-text-field
                    v-model="selectedYear"
                    label="Year"
                    type="number"
                    variant="outlined"
                    @update:model-value="handleHalfYearChange"
                  ></v-text-field>
                </v-col>
              </template>

              <!-- Annual Filter -->
              <v-col v-if="selectedFilter === 'annual'" cols="12" md="3">
                <v-text-field
                  v-model="selectedYear"
                  label="Select Year"
                  type="number"
                  variant="outlined"
                  @update:model-value="handleYearChange"
                ></v-text-field>
              </v-col>

              <!-- Custom Date Range -->
              <template v-if="selectedFilter === 'custom'">
                <v-col cols="12" md="3">
                  <v-menu
                    v-model="menuStates.start"
                    :close-on-content-click="false"
                    transition="scale-transition"
                    min-width="auto"
                  >
                    <template v-slot:activator="{ props }">
                      <v-text-field
                        v-model="dateRange.start"
                        label="From Date"
                        prepend-icon="mdi-calendar"
                        readonly
                        v-bind="props"
                        variant="outlined"
                      ></v-text-field>
                    </template>
                    <v-date-picker
                      v-model="dateRange.start"
                      @update:model-value="handleDateRangeChange"
                    ></v-date-picker>
                  </v-menu>
                </v-col>
                <v-col cols="12" md="3">
                  <v-menu
                    v-model="menuStates.end"
                    :close-on-content-click="false"
                    transition="scale-transition"
                    min-width="auto"
                  >
                    <template v-slot:activator="{ props }">
                      <v-text-field
                        v-model="dateRange.end"
                        label="To Date"
                        prepend-icon="mdi-calendar"
                        readonly
                        v-bind="props"
                        variant="outlined"
                      ></v-text-field>
                    </template>
                    <v-date-picker
                      v-model="dateRange.end"
                      @update:model-value="handleDateRangeChange"
                    ></v-date-picker>
                  </v-menu>
                </v-col>
              </template>

              <v-col cols="12" md="4">
                <v-text-field
                  v-model="memberSearch"
                  label="Search Member"
                  prepend-inner-icon="mdi-magnify"
                  variant="outlined"
                  clearable
                  @update:model-value="handleMemberSearch"
                />
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Report Table -->
    <v-row v-if="!loading">
      <v-col cols="12">
        <v-card>
          <v-card-title>
            <span>Attendance Report</span>
          </v-card-title>
          <v-card-text>
            <v-data-table
              :headers="headers"
              :items="members"
              :loading="loading"
              class="elevation-1"
              :mobile-breakpoint="600"
              :items-per-page="10"
             no-data-text="Nothing here yet — change filters or add data">
              <!-- Member Name -->
              <template v-slot:item.full_name="{ item }">
                <div>
                  <div class="font-weight-medium">{{ item.full_name }}</div>
                  <div class="text-caption text-medium-emphasis">{{ item.gender }}</div>
                </div>
              </template>

              <!-- Event Attendance -->
              <template v-for="event in events" :key="event.event_id" v-slot:[`item.${event.event_id}`]="{ item }">
                <v-chip
                  :color="getStatusColor(item.attendance[event.event_id]?.status)"
                  size="small"
                >
                  <v-icon size="x-small" role="img" :aria-label="item.attendance[event.event_id]?.status || 'Absent'">{{ getStatusIcon(item.attendance[event.event_id]?.status) }}</v-icon>
                </v-chip>
              </template>

              <!-- Stats -->
              <template v-slot:item.stats="{ item }">
                <div class="d-flex align-center">
                  <div class="me-4">
                    <div class="text-caption">Present on Vardi</div>
                    <div class="font-weight-medium">{{ item.stats.presentOnVardi }}</div>
                  </div>
                  <div class="me-4">
                    <div class="text-caption">Present</div>
                    <div class="font-weight-medium">{{ item.stats.present }}</div>
                  </div>
                  <div class="me-4">
                    <div class="text-caption">Absent</div>
                    <div class="font-weight-medium">{{ item.stats.absent }}</div>
                  </div>
                  <div>
                    <div class="text-caption">Total Events</div>
                    <div class="font-weight-medium">{{ item.stats.totalEvents }}</div>
                  </div>
                </div>
              </template>

              <!-- Attendance Percentage -->
              <template v-slot:item.percentage="{ item }">
                <div class="d-flex align-center">
                  <v-progress-circular
                    :model-value="item.stats.percentage"
                    :color="getAttendanceColor(item.stats.percentage)"
                    size="36"
                    width="4"
                  />
                  <span class="ms-2 text-body-2">{{ item.stats.percentage.toFixed(1) }}%</span>
                </div>
              </template>
            </v-data-table>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Export Buttons Row -->
    <v-row v-if="!loading" class="mt-4">
      <v-col cols="12" class="d-flex justify-end">
        <v-btn
          color="success"
          class="me-2"
          @click="exportToExcel"
          :loading="loading"
          :disabled="loading"
          size="large"
        >
          <v-icon start>mdi-file-excel</v-icon>
          Export Excel
        </v-btn>
        <v-btn
          color="primary"
          class="me-2"
          @click="exportToCSV"
          :loading="loading"
          :disabled="loading"
          size="large"
        >
          <v-icon start>mdi-file-delimited</v-icon>
          Export CSV
        </v-btn>
        <v-btn
          color="primary"
          @click="exportToPDF"
          :loading="loading"
          :disabled="loading"
          size="large"
        >
          <v-icon start>mdi-file-pdf-box</v-icon>
          Export PDF
        </v-btn>
      </v-col>
    </v-row>

    <!-- Loading State -->
    <v-row v-else>
      <v-col cols="12" class="d-flex justify-center">
        <v-progress-circular
          indeterminate
          color="primary"
          size="64"
        />
      </v-col>
    </v-row>

    <!-- Snackbar for messages -->
    <v-snackbar
      v-model="snackbar.show"
      :color="snackbar.color"
      :timeout="3000"
    >
      {{ snackbar.text }}
    </v-snackbar>
  </v-container>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { defineStore } from 'pinia'
import { useAttendanceReportStore } from '@/stores/attendanceReport'
import { formatDateForDisplay, formatDateIST, getAttendanceColor } from '@/utils/dateUtils'
import { supabase } from '@/lib/supabase'
import { useMessageStore } from '@/stores/message'

type FilterType = 'monthly' | 'quarterly' | 'semi-annual' | 'annual' | 'custom'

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

const store = useAttendanceReportStore()
const messageStore = useMessageStore()

// State
const selectedFilter = ref<FilterType>('monthly')
const selectedMonth = ref('')
const selectedYear = ref(new Date().getFullYear())
const selectedQuarter = ref(1)
const selectedHalf = ref(1)
const dateRange = ref({
  start: '',
  end: ''
})
const memberSearch = ref('')
const isLoading = ref(false)
const snackbar = ref({
  show: false,
  text: '',
  color: 'success'
})
const months = [
  { title: 'January', value: '01' },
  { title: 'February', value: '02' },
  { title: 'March', value: '03' },
  { title: 'April', value: '04' },
  { title: 'May', value: '05' },
  { title: 'June', value: '06' },
  { title: 'July', value: '07' },
  { title: 'August', value: '08' },
  { title: 'September', value: '09' },
  { title: 'October', value: '10' },
  { title: 'November', value: '11' },
  { title: 'December', value: '12' },
]
const years = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - i)
// Menu states
const menuStates = ref({
  start: false,
  end: false
})

// Initialize default filter based on current date
const initializeDefaultFilter = () => {
  const today = new Date()
  const currentMonth = today.getMonth() + 1 // 1-12
  const currentYear = today.getFullYear()
  
  // Set default year
  selectedYear.value = currentYear
  
  // Set default month
  selectedMonth.value = String(currentMonth).padStart(2, '0')
  
  // Set default quarter
  selectedQuarter.value = Math.ceil(currentMonth / 3)
  
  // Set default half year
  selectedHalf.value = currentMonth <= 6 ? 1 : 2
  
  // Set default filter to monthly
  selectedFilter.value = 'monthly'
  
  // Calculate initial date range
  handleMonthYearChange()
}

// Computed
const loading = computed(() => store.loading || isLoading.value)
const members = computed(() => {
  if (!memberSearch.value) return store.members
  
  const searchTerm = memberSearch.value.toLowerCase()
  return store.members.filter(member => 
    member.full_name.toLowerCase().includes(searchTerm)
  )
})
const events = computed(() => store.events)

const headers = computed(() => {
  const baseHeaders = [
    { title: 'Member', key: 'full_name', sortable: true },
    { title: 'Stats', key: 'stats', sortable: false },
    { title: 'Attendance %', key: 'percentage', sortable: true }
  ]

  // Add event date columns
  const eventHeaders = events.value.map(event => ({
    title: formatDateForDisplay(event.event_date),
    key: event.event_id,
    sortable: false
  }))

  return [...baseHeaders, ...eventHeaders]
})

// Methods
const handleFilterChange = async () => {
  // Reset date range when filter type changes
  dateRange.value = { start: '', end: '' }
  
  // Set initial values based on filter type
  switch (selectedFilter.value) {
    case 'monthly':
      handleMonthYearChange()
      break
    case 'quarterly':
      handleQuarterChange()
      break
    case 'semi-annual':
      handleHalfYearChange()
      break
    case 'annual':
      handleYearChange()
      break
  }

  try {
    await store.loadReport(selectedFilter.value as FilterType)
  } catch (err) {
    console.error('Error loading report:', err)
    showError('Failed to load report')
  }
}

const handleMonthYearChange = () => {
  if (!selectedMonth.value || !selectedYear.value) return
  const year = selectedYear.value
  const month = parseInt(selectedMonth.value)
  
  // Set start date to first day of the month (month is 0-based in Date)
  const startDate = new Date(year, month - 1, 1)
  // Set end date to last day of the month by using the first day of next month minus 1 day
  const endDate = new Date(year, month, 0)
  
  // Format dates as YYYY-MM-DD
  const formatDate = (date: Date) => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }
  
  const newDateRange = {
    start: formatDate(startDate),
    end: formatDate(endDate)
  }
  
  // Update both local state and store with selected month and year
  dateRange.value = newDateRange
  store.updateDateRange('monthly', newDateRange)
  
  console.log('Date range for month filter:', {
    newDateRange,
    selectedMonth: month,
    selectedYear: year,
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString()
  })
  fetchAttendanceData()
}

const handleQuarterChange = () => {
  if (!selectedQuarter.value || !selectedYear.value) return
  
  const quarter = selectedQuarter.value
  const year = selectedYear.value
  
  // Calculate start and end months for the quarter
  const startMonth = (quarter - 1) * 3
  const endMonth = startMonth + 2
  
  // Set start date to first day of the first month in quarter
  const startDate = new Date(year, startMonth, 1)
  // Set end date to last day of the last month in quarter
  const endDate = new Date(year, endMonth + 1, 0)
  
  const newDateRange = {
    start: formatDateIST(startDate),
    end: formatDateIST(endDate)
  }
  
  // Update both local state and store with selected quarter and year
  dateRange.value = newDateRange
  store.loadReport('quarterly', undefined, quarter, year)
}

const handleHalfYearChange = () => {
  if (!selectedHalf.value || !selectedYear.value) return
  
  const year = selectedYear.value
  const isFirstHalf = selectedHalf.value === 1
  
  // Set start date to first day of the first month in half
  const startDate = new Date(year, isFirstHalf ? 0 : 6, 1)
  // Set end date to last day of the last month in half
  const endDate = new Date(year, isFirstHalf ? 5 : 11, 31)
  
  dateRange.value = {
    start: formatDateIST(startDate),
    end: formatDateIST(endDate)
  }
  
  fetchAttendanceData()
}

const handleYearChange = () => {
  if (!selectedYear.value) return
  
  const year = selectedYear.value
  
  // Set start date to first day of the year
  const startDate = new Date(year, 0, 1)
  // Set end date to last day of the year
  const endDate = new Date(year, 11, 31)
  
  dateRange.value = {
    start: formatDateIST(startDate),
    end: formatDateIST(endDate)
  }
  
  fetchAttendanceData()
}

const handleDateRangeChange = () => {
  if (!dateRange.value.start || !dateRange.value.end) return
  
  // Update store with custom date range
  store.updateDateRange('custom', dateRange.value)
  
  fetchAttendanceData()
}

// Helper function to format date as YYYY-MM-DD
const formatDateForQuery = (dateInput: Date | string): string => {
  const date = new Date(dateInput)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const fetchAttendanceData = async () => {
  try {
    isLoading.value = true
    
    // Format dates for query (YYYY-MM-DD)
    const startDate = formatDateForQuery(dateRange.value.start)
    const endDate = formatDateForQuery(dateRange.value.end)
    
    console.log('Fetching attendance data for range:', { start: startDate, end: endDate })
    
    // First fetch all events in the date range (exclude Morning Satsang)
    const { data: eventsData, error: eventsError } = await supabase
      .from('events')
      .select('*')
      .gte('event_date', startDate)
      .lte('event_date', endDate)
      .neq('category', 'Morning Satsang')
      .not('event_name', 'ilike', '%morning satsang%')
      .order('event_date', { ascending: true })

    if (eventsError) {
      console.error('Error fetching events:', eventsError)
      throw new Error(eventsError.message)
    }

    // Get total number of events in the date range
    const totalEventsInRange = eventsData?.length || 0
    console.log('Total events in date range:', totalEventsInRange)

    // Fetch attendance records (only for non-Morning Satsang events)
    const nonMorningSatsangEventIds = eventsData?.map(e => e.event_id) || []

    const { data, error } = await supabase
      .from('sevadal_attendance_view')
      .select('*')
      .gte('event_date', startDate)
      .lte('event_date', endDate)
      .in('event_id', nonMorningSatsangEventIds.length > 0 ? nonMorningSatsangEventIds : ['00000000-0000-0000-0000-000000000000'])
      .order('event_date', { ascending: true })

    if (error) {
      console.error('Error fetching attendance records:', error)
      throw new Error(error.message)
    }

    // Process the data
    if (data) {
      console.log('Fetched attendance records:', data.length)
      
      // Group attendance by member
      const memberAttendance = new Map<string, MemberAttendance>()
      
      // Type assertion with validation
      const attendanceRecords = data as unknown as AttendanceViewRecord[]
      
      attendanceRecords.forEach((record: AttendanceViewRecord) => {
        const memberId = record.member_id
        if (!memberAttendance.has(memberId)) {
          memberAttendance.set(memberId, {
            member_id: memberId,
            full_name: record.member_name,
            gender: record.gender,
            attendance: {},
            stats: {
              present: 0,
              presentOnVardi: 0,
              absent: 0,
              totalEvents: totalEventsInRange,
              percentage: 0
            }
          })
        }
        
        const member = memberAttendance.get(memberId)!
        const eventId = record.event_id
        
        member.attendance[eventId] = {
          status: record.status,
          date: record.event_date,
          time: record.attendance_time || undefined,
          remarks: undefined
        }
        
        // Update stats
        if (record.status === 'Present on Vardi') {
          member.stats.presentOnVardi++
        } else if (record.status === 'Present') {
          member.stats.present++
        } else {
          member.stats.absent++
        }
        
        // Calculate percentage based on total events in range
        const totalPresent = member.stats.present + member.stats.presentOnVardi
        member.stats.percentage = totalEventsInRange > 0 
          ? (totalPresent / totalEventsInRange) * 100 
          : 0
      })
      
      // Update store with processed data
      store.$patch({
        members: Array.from(memberAttendance.values()),
        events: (eventsData || []) as unknown as typeof store.events
      })
    }
  } catch (error) {
    console.error('Error fetching attendance data:', error)
    // Use the message store to show the error
    if (messageStore && typeof messageStore.showMessage === 'function') {
      messageStore.showMessage(
        error instanceof Error ? error.message : 'Failed to fetch attendance data',
        'error'
      )
    } else {
      console.error('Message store not properly initialized')
    }
  } finally {
    isLoading.value = false
  }
}

const handleMemberSearch = () => {
  // The filtering is handled by the computed property
  console.log('Searching for member:', memberSearch.value)
}

const getStatusIcon = (status: string | undefined) => {
  switch (status) {
    case 'Present on Vardi':
    case 'Present':
      return 'mdi-check'
    default:
      return 'mdi-close'
  }
}

const getStatusColor = (status: string | undefined) => {
  switch (status) {
    case 'Present on Vardi':
      return 'success'
    case 'Present':
      return 'primary'
    case 'Absent':
      return 'error'
    default:
      return 'error'
  }
}

const exportToCSV = () => {
  try {
    store.exportToCSV()
    showSuccess('Report exported to CSV successfully')
  } catch (err) {
    console.error('Error exporting to CSV:', err)
    showError('Failed to export report')
  }
}

const exportToExcel = () => {
  try {
    store.exportToExcel()
    showSuccess('Report exported to Excel successfully')
  } catch (err) {
    console.error('Error exporting to Excel:', err)
    showError('Failed to export report')
  }
}

const exportToPDF = async () => {
  try {
    await store.exportToPDF()
    showSuccess('Report exported to PDF successfully')
  } catch (err) {
    console.error('Error exporting to PDF:', err)
    showError('Failed to export report')
  }
}

const showError = (message: string) => {
  snackbar.value = {
    show: true,
    text: message,
    color: 'error'
  }
}

const showSuccess = (message: string) => {
  snackbar.value = {
    show: true,
    text: message,
    color: 'success'
  }
}

// Lifecycle
onMounted(() => {
  initializeDefaultFilter()
})
</script>

<style scoped>
.v-data-table {
  width: 100%;
}
</style> 