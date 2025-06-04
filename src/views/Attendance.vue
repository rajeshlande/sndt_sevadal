<template>
  <v-container fluid>
    <v-row>
      <v-col cols="12">
        <h1 class="text-h4 mb-4">Attendance Management</h1>
      </v-col>
    </v-row>

    <!-- Event Selection Section -->
    <v-row>
      <v-col cols="12">
        <v-card>
          <v-card-title>Select Event</v-card-title>
          <v-card-text>
            <v-row>
              <v-col cols="12" md="6">
                <v-select
                  v-model="selectedEventId"
                  :items="groupedEventItems"
                  item-title="event_name"
                  item-value="event_id"
                  label="Choose an event"
                  variant="outlined"
                  :loading="loading"
                  :disabled="loading"
                  @update:model-value="handleEventSelect"
                >
                  <template v-slot:item="{ props, item }">
                    <v-list-item v-bind="props">
                      <v-list-item-title>
                        {{ formatEventDate(item.raw.event_date) }} | {{ item.raw.location }}
                      </v-list-item-title>
                    </v-list-item>
                  </template>
                </v-select>
              </v-col>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="eventRemarks"
                  label="Event Remarks"
                  variant="outlined"
                  :loading="loading"
                  :disabled="loading"
                  @update:model-value="handleRemarksChange"
                ></v-text-field>
              </v-col>
            </v-row>
            
            <!-- Selected Event Details -->
            <v-row v-if="selectedEvent">
              <v-col cols="12">
                <v-card variant="outlined" class="mt-4">
                  <v-card-text>
                    <v-row>
                      <v-col cols="12" md="3">
                        <div class="text-subtitle-2 text-medium-emphasis">Event Name</div>
                        <div class="text-body-1">{{ selectedEvent.event_name }}</div>
                      </v-col>
                      <v-col cols="12" md="3">
                        <div class="text-subtitle-2 text-medium-emphasis">Event Date</div>
                        <div class="text-body-1">{{ formatEventDate(selectedEvent.event_date) }}</div>
                      </v-col>
                      <v-col cols="12" md="3">
                        <div class="text-subtitle-2 text-medium-emphasis">Location</div>
                        <div class="text-body-1">{{ selectedEvent.location || 'Not specified' }}</div>
                      </v-col>
                      <v-col cols="12" md="3">
                        <div class="text-subtitle-2 text-medium-emphasis">Remarks</div>
                        <div class="text-body-1">{{ selectedEvent.remarks || 'No remarks' }}</div>
                      </v-col>
                    </v-row>
                  </v-card-text>
                </v-card>
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Attendance List Section -->
    <v-row v-if="dataLoaded">
      <v-col cols="12">
        <AttendanceList
          v-if="selectedEventId && selectedEvent?.event_date"
          :members="attendanceMembers"
          :loading="loading"
          :event-id="selectedEventId as string"
          :event-date="selectedEvent.event_date"
          @save="saveAttendance"
        />
      </v-col>
    </v-row>

    <!-- Loading State -->
    <v-row v-else-if="loading">
      <v-col cols="12" class="d-flex flex-column align-center">
        <v-progress-circular
          indeterminate
          color="primary"
          size="64"
          class="mb-4"
        />
        <div class="text-h6 text-medium-emphasis">Loading attendance data...</div>
        
        <!-- Skeleton Loader -->
        <v-card class="w-100 mt-4" variant="outlined">
          <v-card-text>
            <v-skeleton-loader
              type="table"
              class="w-100"
            ></v-skeleton-loader>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Snackbar for Feedback -->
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
import { ref, computed } from 'vue'
import { useAttendanceStore } from '@/stores/attendance'
import { useEventsStore } from '@/stores/events'
import { formatEventDate, getEventCategory, compareDatesIST } from '@/utils/dateUtils'
import type { Event } from '@/types/event'
import type { AttendanceWithMember, CreateAttendance } from '@/stores/attendance'
import AttendanceList from '@/components/attendance/AttendanceList.vue'

// Stores
const attendanceStore = useAttendanceStore()
const eventStore = useEventsStore()

// State
const selectedEventId = ref<string | null>(null)
const selectedEvent = ref<Event | null>(null)
const eventRemarks = ref('')
const dataLoaded = ref(false)
const snackbar = ref({
  show: false,
  text: '',
  color: 'success'
})

// Computed
const loading = computed(() => attendanceStore.loading || eventStore.loading)
const events = computed(() => eventStore.events)

// Categorize and sort events
const categorizedEvents = computed(() => {
  const ongoing: Event[] = []
  const upcoming: Event[] = []
  const past: Event[] = []

  events.value.forEach(event => {
    const category = getEventCategory(event.event_date)
    switch (category) {
      case 'ongoing':
        ongoing.push(event)
        break
      case 'upcoming':
        upcoming.push(event)
        break
      case 'past':
        past.push(event)
        break
    }
  })

  // Sort upcoming events ascending
  upcoming.sort((a, b) => compareDatesIST(a.event_date, b.event_date))
  // Sort past events descending
  past.sort((a, b) => compareDatesIST(b.event_date, a.event_date))

  return {
    ongoing,
    upcoming,
    past
  }
})

// Grouped items for v-select
const groupedEventItems = computed(() => {
  const items = []
  
  // Add ongoing events
  items.push(...categorizedEvents.value.ongoing)
  
  // Add upcoming events
  items.push(...categorizedEvents.value.upcoming)
  
  // Add past events
  items.push(...categorizedEvents.value.past)
  
  return items
})

const attendanceMembers = computed(() => attendanceStore.attendances)

// Methods
const handleEventSelect = async (eventId: string | null) => {
  console.log('Selected event ID:', eventId)
  
  if (!eventId) {
    console.warn('No event selected or event ID is missing')
    return
  }

  dataLoaded.value = false
  const event = events.value.find(e => e.event_id === eventId)
  
  if (!event) {
    console.error('Selected event not found in events list')
    return
  }

  selectedEvent.value = event
  selectedEventId.value = eventId
  attendanceStore.selectedEvent = event
  eventRemarks.value = '' // Reset remarks when event changes
  await attendanceStore.fetchAttendances()
  dataLoaded.value = true
}

const handleRemarksChange = () => {
  // Update remarks for all members
  if (attendanceMembers.value) {
    attendanceMembers.value.forEach(member => {
      if (!member.remarks) {
        member.remarks = eventRemarks.value
      }
    })
  }
}

const saveAttendance = async (updates: AttendanceWithMember[]) => {
  if (!selectedEvent.value) {
    console.error('No event selected')
    return {
      success: false,
      message: 'No event selected'
    }
  }

  try {
    const result = await attendanceStore.saveAttendance(updates)
    
    // Only show message if we have a result
    if (result) {
      const newRecords = result.newRecords ?? 0
      const existingRecords = result.existingRecords ?? 0
      const totalRecords = result.totalRecords ?? 0

      const message = result.success 
        ? `Successfully ${newRecords > 0 ? 'created' : ''}${newRecords > 0 && existingRecords > 0 ? ' and ' : ''}${existingRecords > 0 ? 'updated' : ''} ${totalRecords} attendance record${totalRecords > 1 ? 's' : ''}`
        : result.message

      snackbar.value = {
        show: true,
        text: message,
        color: result.success ? 'success' : 'error'
      }
    }

    return result
  } catch (err) {
    console.error('Error saving attendance:', err)
    const errorMessage = err instanceof Error ? err.message : 'Failed to save attendance'
    
    snackbar.value = {
      show: true,
      text: errorMessage,
      color: 'error'
    }

    return {
      success: false,
      message: errorMessage
    }
  }
}
</script>
