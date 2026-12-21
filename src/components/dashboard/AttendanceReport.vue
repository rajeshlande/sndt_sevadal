<template>
  <v-card class="attendance-report elevation-2" rounded="lg">
    <!-- Header -->
    <v-card-title class="d-flex align-center justify-space-between pa-6 pb-4">
      <div class="d-flex align-center">
        <div class="attendance-icon-wrapper mr-3">
          <v-icon color="info" size="24">mdi-account-clock</v-icon>
        </div>
        <div>
          <h3 class="text-h6 font-weight-semibold mb-0">Attendance Report</h3>
          <p class="text-caption text-medium-emphasis mb-0">Track member attendance and analytics</p>
        </div>
      </div>
      
      <div class="d-flex align-center">
        <!-- View Toggle -->
        <v-btn-toggle
          v-model="viewMode"
          variant="outlined"
          size="small"
          class="mr-2"
          mandatory
        >
          <v-btn value="table" size="small">
            <v-icon size="16">mdi-table</v-icon>
          </v-btn>
          <v-btn value="chart" size="small">
            <v-icon size="16">mdi-chart-pie</v-icon>
          </v-btn>
        </v-btn-toggle>

        <!-- Filter Menu -->
        <v-menu offset-y>
          <template v-slot:activator="{ props }">
            <v-btn
              variant="outlined"
              size="small"
              v-bind="props"
              class="mr-2"
            >
              <v-icon size="16" class="mr-1">mdi-filter</v-icon>
              Filter
              <v-badge
                v-if="activeFiltersCount > 0"
                :content="activeFiltersCount"
                color="primary"
                inline
              />
            </v-btn>
          </template>
          
          <v-card min-width="300">
            <v-card-title class="text-subtitle-1 pa-4 pb-2">
              Filter Options
            </v-card-title>
            
            <v-card-text class="pa-4">
              <!-- Date Range Filter -->
              <div class="mb-4">
                <v-label class="text-caption font-weight-medium mb-2">Date Range</v-label>
                <v-row density="compact">
                  <v-col cols="6">
                    <v-text-field
                      v-model="attendanceFilters.dateFrom"
                      type="date"
                      label="From"
                      variant="outlined"
                      density="compact"
                      hide-details
                    />
                  </v-col>
                  <v-col cols="6">
                    <v-text-field
                      v-model="attendanceFilters.dateTo"
                      type="date"
                      label="To"
                      variant="outlined"
                      density="compact"
                      hide-details
                    />
                  </v-col>
                </v-row>
              </div>

              <!-- Status Filter -->
              <div class="mb-4">
                <v-label class="text-caption font-weight-medium mb-2">Status</v-label>
                <v-select
                  v-model="attendanceFilters.status"
                  :items="statusOptions"
                  label="Select status"
                  variant="outlined"
                  density="compact"
                  multiple
                  chips
                  closable-chips
                  hide-details
                />
              </div>

              <!-- Member Filter -->
              <div class="mb-4">
                <v-label class="text-caption font-weight-medium mb-2">Member</v-label>
                <v-autocomplete
                  v-model="attendanceFilters.member"
                  :items="memberOptions"
                  label="Search member"
                  variant="outlined"
                  density="compact"
                  clearable
                  hide-details
                />
              </div>
            </v-card-text>

            <v-card-actions class="pa-4 pt-0">
              <v-btn
                variant="text"
                size="small"
                @click="clearFilters"
              >
                Clear All
              </v-btn>
              <v-spacer />
              <v-btn
                color="primary"
                variant="flat"
                size="small"
                @click="applyFilters"
              >
                Apply
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-menu>

        <!-- Export Button -->
        <v-btn
          variant="text"
          size="small"
          @click="exportData"
        >
          <v-icon size="16" class="mr-1">mdi-download</v-icon>
          Export
        </v-btn>
      </div>
    </v-card-title>

    <v-divider />

    <!-- Loading State -->
    <div v-if="loading" class="pa-6">
      <div class="d-flex align-center justify-center" style="min-height: 300px;">
        <v-progress-circular color="info" indeterminate size="40" />
      </div>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="pa-6">
      <v-alert
        type="error"
        variant="tonal"
        class="mb-4"
      >
        <div class="d-flex align-center justify-space-between">
          <span>{{ error }}</span>
          <v-btn
            variant="text"
            color="error"
            size="small"
            @click="$emit('retry')"
          >
            Retry
          </v-btn>
        </div>
      </v-alert>
    </div>

    <!-- Content -->
    <div v-else>
      <!-- Table View -->
      <div v-if="viewMode === 'table'">
        <!-- Desktop Table -->
        <div v-if="!$vuetify.display.mobile">
          <v-data-table
            :headers="tableHeaders"
            :items="filteredAttendance"
            :items-per-page="itemsPerPage"
            :loading="loading"
            class="attendance-table"
            item-key="id"
           no-data-text="Nothing here yet — change filters or add data">
            <!-- Member Name -->
            <template v-slot:item.memberName="{ item }">
              <div class="d-flex align-center">
                <v-avatar size="32" class="mr-3" color="primary">
                  <span class="text-caption font-weight-bold">
                    {{ getInitials(item.memberName) }}
                  </span>
                </v-avatar>
                <div>
                  <div class="text-subtitle-2 font-weight-medium">{{ item.memberName }}</div>
                  <div class="text-caption text-medium-emphasis">ID: {{ item.memberId }}</div>
                </div>
              </div>
            </template>

            <!-- Event -->
            <template v-slot:item.eventTitle="{ item }">
              <div>
                <div class="text-body-2 font-weight-medium">{{ item.eventTitle }}</div>
                <div class="text-caption text-medium-emphasis">{{ formatDate(item.date) }}</div>
              </div>
            </template>

            <!-- Status -->
            <template v-slot:item.status="{ item }">
              <v-chip
                :color="getStatusColor(item.status)"
                variant="tonal"
                size="small"
                class="font-weight-medium"
              >
                <v-icon
                  :icon="getStatusIcon(item.status)"
                  size="14"
                  class="mr-1"
                />
                {{ item.status }}
              </v-chip>
            </template>

            <!-- Check-in Time -->
            <template v-slot:item.checkInTime="{ item }">
              <div v-if="item.checkInTime" class="d-flex align-center">
                <v-icon size="14" class="mr-1 text-medium-emphasis">mdi-clock</v-icon>
                <span class="text-body-2">{{ item.checkInTime }}</span>
              </div>
              <span v-else class="text-caption text-medium-emphasis">—</span>
            </template>

            <!-- Notes -->
            <template v-slot:item.notes="{ item }">
              <div v-if="item.notes" class="notes-cell">
                <v-tooltip location="top">
                  <template v-slot:activator="{ props }">
                    <span
                      v-bind="props"
                      class="text-body-2 notes-text"
                    >
                      {{ truncateText(item.notes, 30) }}
                    </span>
                  </template>
                  <span>{{ item.notes }}</span>
                </v-tooltip>
              </div>
              <span v-else class="text-caption text-medium-emphasis">—</span>
            </template>

            <!-- Actions -->
            <template v-slot:item.actions="{ item }">
              <v-btn
                variant="text"
                icon
                size="small"
                @click="editAttendance(item)"
              >
                <v-icon size="16">mdi-pencil</v-icon>
              </v-btn>
            </template>
          </v-data-table>
        </div>

        <!-- Mobile Cards -->
        <div v-else class="attendance-mobile pa-4">
          <v-row>
            <v-col
              v-for="record in filteredAttendance"
              :key="record.id"
              cols="12"
            >
              <v-card
                class="attendance-mobile-card"
                variant="outlined"
                @click="editAttendance(record)"
              >
                <v-card-text class="pa-4">
                  <!-- Header -->
                  <div class="d-flex align-center justify-space-between mb-3">
                    <div class="d-flex align-center">
                      <v-avatar size="32" class="mr-3" color="primary">
                        <span class="text-caption font-weight-bold">
                          {{ getInitials(record.memberName) }}
                        </span>
                      </v-avatar>
                      <div>
                        <div class="text-subtitle-2 font-weight-medium">{{ record.memberName }}</div>
                        <div class="text-caption text-medium-emphasis">{{ record.memberId }}</div>
                      </div>
                    </div>
                    <v-chip
                      :color="getStatusColor(record.status)"
                      variant="tonal"
                      size="small"
                    >
                      {{ record.status }}
                    </v-chip>
                  </div>

                  <!-- Event Info -->
                  <div class="mb-3">
                    <div class="text-body-2 font-weight-medium mb-1">{{ record.eventTitle }}</div>
                    <div class="d-flex align-center text-caption text-medium-emphasis">
                      <v-icon size="14" class="mr-1">mdi-calendar</v-icon>
                      {{ formatDate(record.date) }}
                      <span v-if="record.checkInTime" class="ml-3">
                        <v-icon size="14" class="mr-1">mdi-clock</v-icon>
                        {{ record.checkInTime }}
                      </span>
                    </div>
                  </div>

                  <!-- Notes -->
                  <div v-if="record.notes" class="text-caption text-medium-emphasis">
                    <strong>Notes:</strong> {{ record.notes }}
                  </div>
                </v-card-text>
              </v-card>
            </v-col>
          </v-row>
        </div>

        <!-- Pagination -->
        <div v-if="filteredAttendance.length > itemsPerPage" class="pa-4">
          <v-pagination
            v-model="currentPage"
            :length="Math.ceil(filteredAttendance.length / itemsPerPage)"
            :total-visible="5"
            color="info"
          />
        </div>
      </div>

      <!-- Chart View -->
      <div v-else-if="viewMode === 'chart'" class="chart-container pa-6">
        <div class="text-center mb-4">
          <h4 class="text-h6 font-weight-semibold mb-2">Attendance Distribution</h4>
          <p class="text-caption text-medium-emphasis">Visual breakdown of attendance status</p>
        </div>
        
        <!-- Chart placeholder - would integrate with Chart.js -->
        <div class="chart-placeholder">
          <v-row>
            <v-col cols="12" md="8">
              <div class="chart-area">
                <div class="d-flex align-center justify-center" style="height: 300px; border: 2px dashed rgba(var(--v-border-color), 0.3); border-radius: 8px;">
                  <div class="text-center">
                    <v-icon size="48" class="mb-2 text-medium-emphasis">mdi-chart-pie</v-icon>
                    <div class="text-body-2 text-medium-emphasis">Chart.js Integration</div>
                    <div class="text-caption text-medium-emphasis">Pie chart showing attendance distribution</div>
                  </div>
                </div>
              </div>
            </v-col>
            <v-col cols="12" md="4">
              <div class="chart-legend">
                <h5 class="text-subtitle-1 font-weight-semibold mb-3">Legend</h5>
                <div
                  v-for="(item, index) in chartLegend"
                  :key="index"
                  class="d-flex align-center justify-space-between mb-2"
                >
                  <div class="d-flex align-center">
                    <div
                      class="legend-color mr-2"
                      :style="{ backgroundColor: item.color }"
                    ></div>
                    <span class="text-body-2">{{ item.label }}</span>
                  </div>
                  <span class="text-body-2 font-weight-medium">{{ item.value }}%</span>
                </div>
              </div>
            </v-col>
          </v-row>
        </div>
      </div>
    </div>
  </v-card>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { AttendanceRecord } from '../../services/enhancedDashboardService'

interface Props {
  attendanceRecords: AttendanceRecord[]
  loading?: boolean
  error?: string | null
  itemsPerPage?: number
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  error: null,
  itemsPerPage: 10
})

const emit = defineEmits<{
  retry: []
  filter: [filters: any]
  edit: [record: AttendanceRecord]
  export: []
}>()

// State
const viewMode = ref<'table' | 'chart'>('table')
const currentPage = ref(1)

const attendanceFilters = ref({
  dateFrom: '',
  dateTo: '',
  status: [] as string[],
  member: ''
})

// Options
const statusOptions = [
  { title: 'Present', value: 'Present' },
  { title: 'Absent', value: 'Absent' },
  { title: 'Present on Vardi', value: 'Present on Vardi' },
  { title: 'Late', value: 'Late' },
  { title: 'Excused', value: 'Excused' }
]

const memberOptions = computed(() => {
  const uniqueMembers = [...new Set(props.attendanceRecords.map(record => record.memberName))]
  return uniqueMembers.map(name => ({ title: name, value: name }))
})

// Table headers
const tableHeaders = [
  { title: 'Member', key: 'memberName', sortable: true },
  { title: 'Event', key: 'eventTitle', sortable: true },
  { title: 'Status', key: 'status', sortable: true },
  { title: 'Check-in', key: 'checkInTime', sortable: false },
  { title: 'Notes', key: 'notes', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, width: '80px' }
]

// Computed properties
const activeFiltersCount = computed(() => {
  let count = 0
  if (attendanceFilters.value.dateFrom) count++
  if (attendanceFilters.value.dateTo) count++
  if (attendanceFilters.value.status.length > 0) count++
  if (attendanceFilters.value.member) count++
  return count
})

const filteredAttendance = computed(() => {
  let filtered = [...props.attendanceRecords]

  // Date filtering
  if (attendanceFilters.value.dateFrom) {
    filtered = filtered.filter(record => record.date >= attendanceFilters.value.dateFrom)
  }
  if (attendanceFilters.value.dateTo) {
    filtered = filtered.filter(record => record.date <= attendanceFilters.value.dateTo)
  }

  // Status filtering
  if (attendanceFilters.value.status.length > 0) {
    filtered = filtered.filter(record => attendanceFilters.value.status.includes(record.status))
  }

  // Member filtering
  if (attendanceFilters.value.member) {
    filtered = filtered.filter(record => record.memberName === attendanceFilters.value.member)
  }

  return filtered
})

const chartLegend = computed(() => {
  const statusCounts = props.attendanceRecords.reduce((acc, record) => {
    acc[record.status] = (acc[record.status] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const total = props.attendanceRecords.length
  const colors = {
    'Present': 'var(--color-success)',
    'Absent': 'var(--color-error)',
    'Present on Vardi': 'var(--color-primary)',
    'Late': 'var(--color-warning)',
    'Excused': 'var(--color-info)'
  }

  return Object.entries(statusCounts).map(([status, count]) => ({
    label: status,
    value: Math.round((count / total) * 100),
    color: colors[status as keyof typeof colors] || 'var(--color-secondary)'
  }))
})

// Helper functions
const formatDate = (dateString: string) => {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}

const getInitials = (name: string) => {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
}

const getStatusColor = (status: string) => {
  const colors = {
    'Present': 'success',
    'Absent': 'error',
    'Present on Vardi': 'info',
    'Late': 'warning',
    'Excused': 'purple'
  }
  return colors[status as keyof typeof colors] || 'grey'
}

const getStatusIcon = (status: string) => {
  const icons = {
    'Present': 'mdi-check-circle',
    'Absent': 'mdi-close-circle',
    'Present on Vardi': 'mdi-shield-check',
    'Late': 'mdi-clock-alert',
    'Excused': 'mdi-account-check'
  }
  return icons[status as keyof typeof icons] || 'mdi-help-circle'
}

const truncateText = (text: string, maxLength: number) => {
  return text.length > maxLength ? text.slice(0, maxLength) + '...' : text
}

// Event handlers
const applyFilters = () => {
  emit('filter', attendanceFilters.value)
}

const clearFilters = () => {
  attendanceFilters.value = {
    dateFrom: '',
    dateTo: '',
    status: [],
    member: ''
  }
  applyFilters()
}

const editAttendance = (record: AttendanceRecord) => {
  emit('edit', record)
}

const exportData = () => {
  emit('export')
}

// Watch for filter changes
watch(attendanceFilters, () => {
  currentPage.value = 1
}, { deep: true })
</script>

<style scoped lang="scss">
.attendance-report {
  border-radius: 16px !important;
}

.attendance-icon-wrapper {
  background: rgba(var(--v-theme-info), 0.1);
  border-radius: 8px;
  padding: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.attendance-table {
  :deep(.v-data-table__wrapper) {
    border-radius: 0;
  }
  
  :deep(.v-data-table-header) {
    background-color: rgba(var(--v-theme-surface), 1);
  }
  
  @media (hover: hover) and (pointer: fine) {
    :deep(.v-data-table__tr:hover) {
      background-color: rgba(var(--v-theme-info), 0.04);
    }
  }
}

.notes-cell {
  max-width: 200px;
}

.notes-text {
  cursor: help;
  border-bottom: 1px dotted rgba(var(--v-border-color), 0.5);
}

.attendance-mobile-card {
  transition: all 0.2s ease;
  cursor: pointer;
  
  @media (hover: hover) and (pointer: fine) {
    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    }
  }

  &:active {
    transform: scale(0.98);
  }
}

.chart-container {
  min-height: 400px;
}

.chart-area {
  height: 100%;
}

.legend-color {
  width: 12px;
  height: 12px;
  border-radius: 2px;
  flex-shrink: 0;
}

// Responsive adjustments
@media (max-width: 600px) {
  .attendance-report {
    .v-card-title {
      padding: 16px 16px 12px 16px !important;
      flex-direction: column;
      align-items: flex-start !important;
      gap: 12px;
      
      .text-h6 {
        font-size: 1.1rem !important;
      }
    }
  }
}

// Dark theme adjustments
.v-theme--dark {
  .attendance-table {
    @media (hover: hover) and (pointer: fine) {
      :deep(.v-data-table__tr:hover) {
        background-color: rgba(var(--v-theme-info), 0.08);
      }
    }
  }
  
  @media (hover: hover) and (pointer: fine) {
    .attendance-mobile-card:hover {
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    }
  }
}
</style>