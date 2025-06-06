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
                    ref="startMenu"
                    v-model="startMenu"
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
                    ref="endMenu"
                    v-model="endMenu"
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
            >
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
                  {{ getStatusEmoji(item.attendance[event.event_id]?.status) }}
                </v-chip>
              </template>

              <!-- Stats -->
              <template v-slot:item.stats="{ item }">
                <div class="d-flex align-center">
                  <div class="me-4">
                    <div class="text-caption">Present</div>
                    <div class="font-weight-medium">{{ item.stats.present }}</div>
                  </div>
                  <div class="me-4">
                    <div class="text-caption">Present on Vardi</div>
                    <div class="font-weight-medium">{{ item.stats.presentOnVardi }}</div>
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
          color="primary"
          class="me-2"
          @click="exportToCSV"
          :loading="loading"
          :disabled="loading"
          size="large"
        >
          <v-icon start>mdi-file-excel</v-icon>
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
import { useAttendanceReportStore } from '@/stores/attendanceReport'
import { formatDateForDisplay, getAttendanceColor } from '@/utils/dateUtils'
import { supabase } from '@/lib/supabase'

type FilterType = 'monthly' | 'quarterly' | 'semi-annual' | 'annual' | 'custom'

interface AttendanceRecord {
  id: string
  attendance_status: string
  sevadal_members: {
    id: string
    full_name: string
    new_p_no: string
  }
  events: {
    event_id: string
    event_name: string
    event_date: string
  }
}

const store = useAttendanceReportStore()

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
const startMenu = ref(false)
const endMenu = ref(false)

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
  
  // Set start date to first day of the month
  const startDate = new Date(year, month - 1, 1)
  // Set end date to last day of the month by using the next month's 0th day
  const endDate = new Date(year, month, 0)
  
  // Format dates as YYYY-MM-DD
  const formatDate = (date: Date) => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }
  
  dateRange.value = {
    start: formatDate(startDate),
    end: formatDate(endDate)
  }
  
  console.log('Date range for month filter:', dateRange.value)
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
  
  dateRange.value = {
    start: startDate.toISOString().split('T')[0],
    end: endDate.toISOString().split('T')[0]
  }
  
  fetchAttendanceData()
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
    start: startDate.toISOString().split('T')[0],
    end: endDate.toISOString().split('T')[0]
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
    start: startDate.toISOString().split('T')[0],
    end: endDate.toISOString().split('T')[0]
  }
  
  fetchAttendanceData()
}

const handleDateRangeChange = () => {
  if (!dateRange.value.start || !dateRange.value.end) return
  fetchAttendanceData()
}

const fetchAttendanceData = async () => {
  try {
    isLoading.value = true
    console.log('Fetching attendance data for range:', dateRange.value)
    
    // First fetch all events in the date range
    const { data: eventsData, error: eventsError } = await supabase
      .from('events')
      .select('*')
      .gte('event_date', dateRange.value.start)
      .lte('event_date', dateRange.value.end)
      .order('event_date', { ascending: true })

    if (eventsError) throw eventsError

    // Get total number of events in the date range
    const totalEventsInRange = eventsData?.length || 0
    console.log('Total events in date range:', totalEventsInRange)

    // Then fetch attendance records
    const { data, error } = await supabase
      .from('sevadal_attendance')
      .select(`
        id,
        attendance_status,
        sevadal_members!inner (
          id,
          full_name,
          new_p_no
        ),
        events!inner (
          event_id,
          event_name,
          event_date
        )
      `)
      .gte('events.event_date', dateRange.value.start)
      .lte('events.event_date', dateRange.value.end)
      .order('events(event_date)', { ascending: true })
      .not('events', 'is', null)

    if (error) throw error

    // Process the data
    if (data) {
      console.log('Fetched attendance records:', data.length)
      // Cast the data to unknown first, then to our type
      const attendanceData = (data as unknown) as AttendanceRecord[]
      
      // Group attendance by member
      const memberAttendance = new Map()
      
      attendanceData.forEach(record => {
        const memberId = record.sevadal_members.id
        if (!memberAttendance.has(memberId)) {
          memberAttendance.set(memberId, {
            id: memberId,
            full_name: record.sevadal_members.full_name,
            new_p_no: record.sevadal_members.new_p_no,
            attendance: {},
            stats: {
              present: 0,
              presentOnVardi: 0,
              absent: 0,
              totalEvents: totalEventsInRange, // Use total events in range
              percentage: 0
            }
          })
        }
        
        const member = memberAttendance.get(memberId)
        const eventId = record.events.event_id
        
        member.attendance[eventId] = {
          status: record.attendance_status,
          event_date: record.events.event_date,
          event_name: record.events.event_name
        }
        
        // Update stats
        if (record.attendance_status === 'Present on Vardi') {
          member.stats.presentOnVardi++
        } else if (record.attendance_status === 'Present') {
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
        events: eventsData || []
      })
    }
  } catch (error) {
    console.error('Error fetching attendance data:', error)
    showError('Failed to fetch attendance data')
  } finally {
    isLoading.value = false
  }
}

const handleMemberSearch = () => {
  // The filtering is handled by the computed property
  console.log('Searching for member:', memberSearch.value)
}

const getStatusEmoji = (status: string | undefined) => {
  switch (status) {
    case 'Present on Vardi':
      return '✅'
    case 'Present':
      return '🟦'
    case 'Absent':
      return '❌'
    default:
      return '❌'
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