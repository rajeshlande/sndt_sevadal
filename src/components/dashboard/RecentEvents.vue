<template>
  <v-card class="sneat-card">
    <v-card-title class="d-flex align-center">
      <v-icon icon="mdi-calendar-clock" class="me-2" />
      Recent Events
      <v-spacer />
      <v-btn
        variant="text"
        color="primary"
        prepend-icon="mdi-plus"
        to="/events"
      >
        New Event
      </v-btn>
    </v-card-title>

    <v-card-text>
      <v-data-table
        :headers="headers"
        :items="events"
        :loading="loading"
        :error="error"
        hover
        class="elevation-0"
       :items-per-page="25" no-data-text="Nothing here yet — change filters or add data">
        <template #item.event_date="{ item }">
          <div class="d-flex flex-column">
            <span class="text-body-2">{{ formatEventDate(item.event_date) }}</span>
            <span class="text-caption text-medium-emphasis">{{ getEventCategory(item.event_date) }}</span>
          </div>
        </template>

        <template #item.attendance="{ item }">
          <div class="d-flex flex-column">
            <!-- Male Attendance -->
            <div class="d-flex align-center mb-1">
              <v-icon role="img" :aria-label="'Male'"
                icon="mdi-gender-male"
                color="primary"
                size="small"
                class="me-1"
              />
              <v-progress-linear
                :model-value="item.male_percentage"
                :color="getAttendanceColor(item.male_percentage)"
                height="8"
                rounded
                class="me-2"
              />
              <span class="text-caption font-weight-medium">
                {{ item.male_percentage ? item.male_percentage.toFixed(2) : '0.00' }}%
              </span>
            </div>
            
            <!-- Female Attendance -->
            <div class="d-flex align-center">
              <v-icon role="img" :aria-label="'Female'"
                icon="mdi-gender-female"
                color="error"
                size="small"
                class="me-1"
              />
              <v-progress-linear
                :model-value="item.female_percentage"
                :color="getAttendanceColor(item.female_percentage)"
                height="8"
                rounded
                class="me-2"
              />
              <span class="text-caption font-weight-medium">
                {{ item.female_percentage ? item.female_percentage.toFixed(2) : '0.00' }}%
              </span>
            </div>

            <!-- Total Attendance -->
            <div class="text-caption text-medium-emphasis mt-1">
              Total: {{ item.total_attendance }} ({{ item.male_attendance }}M, {{ item.female_attendance }}F)
            </div>
          </div>
        </template>

        <template #item.actions="{ item }">
          <div class="d-flex gap-2">
          <v-btn
            variant="text"
            color="primary"
            size="small"
            :to="`/events/${item.id}`"
              class="me-2"
          >
            <v-icon icon="mdi-eye" />
          </v-btn>
            <v-btn
              variant="text"
              color="primary"
              size="small"
              @click="viewAttendanceReport(item)"
            >
              <v-icon icon="mdi-clipboard-check" />
              <span class="ms-1">Report</span>
            </v-btn>
          </div>
        </template>

        <template #bottom>
          <div class="text-center pt-2">
            <v-btn
              variant="text"
              color="primary"
              to="/events"
            >
              View All Events
            </v-btn>
          </div>
        </template>
      </v-data-table>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { formatEventDate, getEventCategory } from '@/utils/dateUtils'
import { useRouter } from 'vue-router'

interface Event {
  id: number
  event_id: string
  event_name: string
  event_date: string
  location: string
  total_attendance: number
  male_attendance: number
  female_attendance: number
  male_percentage: number
  female_percentage: number
}

const router = useRouter()

const headers = [
  { title: 'Event Name', key: 'event_name', align: 'start' },
  { title: 'Date', key: 'event_date', sortable: true, align: 'start' },
  { title: 'Location', key: 'location', align: 'start' },
  { title: 'Attendance', key: 'attendance', align: 'center' },
  { title: 'Actions', key: 'actions', align: 'end', sortable: false }
] as const

defineProps<{
  events: Event[]
  loading?: boolean
  error?: string | null
}>()

const getAttendanceColor = (percentage: number) => {
  if (percentage >= 75) return 'success'
  if (percentage >= 50) return 'info'
  return 'warning'
}

const viewAttendanceReport = (event: Event) => {
  if (!event.event_id) {
    console.error('Invalid event_id:', event)
    return
  }
  console.log('Navigating to event attendance report for event:', event)
  router.push({
    path: '/event-attendance-report',
    query: { event_id: event.event_id }
  })
}
</script>

<style lang="scss" scoped>
.sneat-card {
  height: 100%;
}

:deep(.v-progress-linear) {
  min-width: 80px;
}

.gap-2 {
  gap: 8px;
}
</style> 