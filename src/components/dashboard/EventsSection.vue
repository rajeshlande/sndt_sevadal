<template>
  <v-card class="events-section elevation-2" rounded="lg">
    <!-- Header -->
    <v-card-title class="d-flex align-center justify-space-between pa-6 pb-4">
      <div class="d-flex align-center">
        <div class="events-icon-wrapper mr-3">
          <v-icon color="primary" size="24">mdi-calendar-multiple</v-icon>
        </div>
        <div>
          <h3 class="text-h6 font-weight-semibold mb-0">Recent Events</h3>
          <p class="text-caption text-medium-emphasis mb-0">Latest 5 upcoming events</p>
        </div>
      </div>
      
      <div class="d-flex align-center">
        <v-btn
          variant="text"
          color="primary"
          size="small"
          @click="refreshEvents"
          :loading="loading"
        >
          <v-icon size="18" class="mr-1">mdi-refresh</v-icon>
          Refresh
        </v-btn>
        
        <v-menu offset-y>
          <template v-slot:activator="{ props }">
            <v-btn
              variant="text"
              icon
              size="small"
              v-bind="props"
            >
              <v-icon>mdi-dots-vertical</v-icon>
            </v-btn>
          </template>
          <v-list density="compact">
            <v-list-item @click="viewAllEvents">
              <v-list-item-title>View All Events</v-list-item-title>
            </v-list-item>
            <v-list-item @click="exportEvents">
              <v-list-item-title>Export Data</v-list-item-title>
            </v-list-item>
          </v-list>
        </v-menu>
      </div>
    </v-card-title>

    <v-divider />

    <!-- Loading State -->
    <div v-if="loading" class="pa-6">
      <div class="d-flex align-center justify-center" style="min-height: 200px;">
        <v-progress-circular color="primary" indeterminate size="40" />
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

    <!-- Desktop View - Data Table -->
    <div v-else-if="!$vuetify.display.mobile" class="events-desktop">
      <v-data-table
        :headers="tableHeaders"
        :items="events"
        :items-per-page="itemsPerPage"
        :loading="loading"
        class="events-table"
        hide-default-footer
       no-data-text="Nothing here yet — change filters or add data">
        <!-- Event Title -->
        <template v-slot:item.title="{ item }">
          <div class="d-flex align-center">
            <div class="event-type-indicator mr-3" :style="getEventTypeStyle(item.type)"></div>
            <div>
              <div class="text-subtitle-2 font-weight-medium">{{ item.title }}</div>
              <div class="text-caption text-medium-emphasis">{{ item.type }}</div>
            </div>
          </div>
        </template>

        <!-- Date -->
        <template v-slot:item.date="{ item }">
          <div class="text-body-2">{{ formatDate(item.date) }}</div>
          <div class="text-caption text-medium-emphasis">{{ getRelativeDate(item.date) }}</div>
        </template>

        <!-- Location -->
        <template v-slot:item.location="{ item }">
          <div class="d-flex align-center">
            <v-icon size="16" class="mr-1 text-medium-emphasis">mdi-map-marker</v-icon>
            <span class="text-body-2">{{ item.location }}</span>
          </div>
        </template>

        <!-- Attendance -->
        <template v-slot:item.attendance="{ item }">
          <div class="d-flex align-center">
            <v-progress-linear
              :model-value="(item.attendees / item.maxCapacity) * 100"
              :color="getAttendanceColor(item.attendees, item.maxCapacity)"
              height="6"
              rounded
              class="mr-2"
              style="min-width: 60px;"
            />
            <span class="text-caption">{{ item.attendees }}/{{ item.maxCapacity }}</span>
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
            {{ item.status }}
          </v-chip>
        </template>

        <!-- Actions -->
        <template v-slot:item.actions="{ item }">
          <div class="d-flex">
            <v-btn
              variant="text"
              icon
              size="small"
              @click="viewEvent(item)"
            >
              <v-icon size="18">mdi-eye</v-icon>
            </v-btn>
            <v-btn
              variant="text"
              icon
              size="small"
              @click="editEvent(item)"
            >
              <v-icon size="18">mdi-pencil</v-icon>
            </v-btn>
          </div>
        </template>
      </v-data-table>

      <!-- Pagination for large datasets -->
      <div v-if="events.length > itemsPerPage" class="pa-4">
        <v-pagination
          v-model="currentPage"
          :length="Math.ceil(events.length / itemsPerPage)"
          :total-visible="5"
          color="primary"
        />
      </div>
    </div>

    <!-- Mobile View - Card Layout -->
    <div v-else class="events-mobile pa-4">
      <v-row>
        <v-col
          v-for="event in events"
          :key="event.id"
          cols="12"
        >
          <v-card
            class="event-mobile-card"
            variant="outlined"
            @click="viewEvent(event)"
          >
            <v-card-text class="pa-4">
              <!-- Header -->
              <div class="d-flex align-center justify-space-between mb-3">
                <div class="d-flex align-center">
                  <div class="event-type-indicator mr-2" :style="getEventTypeStyle(event.type)"></div>
                  <v-chip
                    :color="getStatusColor(event.status)"
                    variant="tonal"
                    size="small"
                  >
                    {{ event.status }}
                  </v-chip>
                </div>
                <v-btn
                  variant="text"
                  icon
                  size="small"
                  @click.stop="editEvent(event)"
                >
                  <v-icon size="18">mdi-dots-vertical</v-icon>
                </v-btn>
              </div>

              <!-- Title -->
              <h4 class="text-subtitle-1 font-weight-semibold mb-2">{{ event.title }}</h4>

              <!-- Details -->
              <div class="event-details">
                <div class="d-flex align-center mb-2">
                  <v-icon size="16" class="mr-2 text-medium-emphasis">mdi-calendar</v-icon>
                  <span class="text-body-2">{{ formatDate(event.date) }}</span>
                  <span class="text-caption text-medium-emphasis ml-2">({{ getRelativeDate(event.date) }})</span>
                </div>
                
                <div class="d-flex align-center mb-3">
                  <v-icon size="16" class="mr-2 text-medium-emphasis">mdi-map-marker</v-icon>
                  <span class="text-body-2">{{ event.location }}</span>
                </div>

                <!-- Attendance Progress -->
                <div class="d-flex align-center justify-space-between">
                  <span class="text-caption text-medium-emphasis">Attendance</span>
                  <span class="text-caption font-weight-medium">{{ event.attendees }}/{{ event.maxCapacity }}</span>
                </div>
                <v-progress-linear
                  :model-value="(event.attendees / event.maxCapacity) * 100"
                  :color="getAttendanceColor(event.attendees, event.maxCapacity)"
                  height="6"
                  rounded
                  class="mt-1"
                />
              </div>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>
    </div>
  </v-card>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Event } from '../../services/enhancedDashboardService'

interface Props {
  events: Event[]
  loading?: boolean
  error?: string | null
  itemsPerPage?: number
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  error: null,
  itemsPerPage: 5
})

const emit = defineEmits<{
  retry: []
  refresh: []
  viewEvent: [event: Event]
  editEvent: [event: Event]
  viewAll: []
  export: []
}>()

const currentPage = ref(1)

// Table headers for desktop view
const tableHeaders = [
  { title: 'Event', key: 'title', sortable: true },
  { title: 'Date', key: 'date', sortable: true },
  { title: 'Location', key: 'location', sortable: false },
  { title: 'Attendance', key: 'attendance', sortable: false },
  { title: 'Status', key: 'status', sortable: true },
  { title: 'Actions', key: 'actions', sortable: false, width: '100px' }
]

// Helper functions
const formatDate = (dateString: string) => {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}

const getRelativeDate = (dateString: string) => {
  const date = new Date(dateString)
  const now = new Date()
  const diffTime = date.getTime() - now.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  
  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Tomorrow'
  if (diffDays > 1) return `In ${diffDays} days`
  if (diffDays === -1) return 'Yesterday'
  return `${Math.abs(diffDays)} days ago`
}

const getEventTypeStyle = (type: string) => {
  const colors = {
    workshop: 'var(--color-primary)',
    training: 'var(--color-success)',
    meeting: 'var(--color-warning)',
    ceremony: 'var(--color-info)'
  }
  
  return {
    width: '4px',
    height: '24px',
    backgroundColor: colors[type as keyof typeof colors] || 'var(--color-secondary)',
    borderRadius: '2px'
  }
}

const getStatusColor = (status: string) => {
  const colors = {
    upcoming: 'primary',
    ongoing: 'success',
    completed: 'info',
    cancelled: 'error'
  }
  
  return colors[status as keyof typeof colors] || 'grey'
}

const getAttendanceColor = (attendees: number, maxCapacity: number) => {
  const percentage = (attendees / maxCapacity) * 100
  if (percentage >= 80) return 'success'
  if (percentage >= 60) return 'warning'
  return 'error'
}

// Event handlers
const refreshEvents = () => {
  emit('refresh')
}

const viewEvent = (event: Event) => {
  emit('viewEvent', event)
}

const editEvent = (event: Event) => {
  emit('editEvent', event)
}

const viewAllEvents = () => {
  emit('viewAll')
}

const exportEvents = () => {
  emit('export')
}
</script>

<style scoped lang="scss">
.events-section {
  border-radius: 16px !important;
}

.events-icon-wrapper {
  background: rgba(var(--v-theme-primary), 0.1);
  border-radius: 8px;
  padding: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.events-table {
  :deep(.v-data-table__wrapper) {
    border-radius: 0;
  }
  
  :deep(.v-data-table-header) {
    background-color: rgba(var(--v-theme-surface), 1);
  }
  
  @media (hover: hover) and (pointer: fine) {
    :deep(.v-data-table__tr:hover) {
      background-color: rgba(var(--v-theme-primary), 0.04);
    }
  }
}

.event-type-indicator {
  flex-shrink: 0;
}

.event-mobile-card {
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

.event-details {
  .v-icon {
    opacity: 0.7;
  }
}

// Responsive adjustments
@media (max-width: 600px) {
  .events-section {
    .v-card-title {
      padding: 16px 16px 12px 16px !important;
      
      .text-h6 {
        font-size: 1.1rem !important;
      }
    }
  }
}

// Dark theme adjustments
.v-theme--dark {
  .events-table {
    @media (hover: hover) and (pointer: fine) {
      :deep(.v-data-table__tr:hover) {
        background-color: rgba(var(--v-theme-primary), 0.08);
      }
    }
  }
  
  @media (hover: hover) and (pointer: fine) {
    .event-mobile-card:hover {
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    }
  }
}
</style>