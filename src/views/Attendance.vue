<template>
  <v-container fluid>
    <v-row>
      <v-col cols="12">
        <h1 class="text-h4 mb-4">Manual Attendance Management</h1>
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
          @save="handleSave"
          @error="handleError"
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
  </v-container>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useAttendanceStore } from '@/stores/attendance'
import { useEventsStore } from '@/stores/events'
import { useMessageStore } from '@/stores/message'
import { formatEventDate, getEventCategory, compareDatesIST } from '@/utils/dateUtils'
import type { Event } from '@/types/event'
import type { AttendanceWithMember, CreateAttendance, AttendanceResponse } from '@/stores/attendance'
import AttendanceList from '@/components/attendance/AttendanceList.vue'
import { supabase } from '@/lib/supabase'

// Stores
const attendanceStore = useAttendanceStore()
const eventStore = useEventsStore()
const messageStore = useMessageStore()

// State
const selectedEventId = ref<string | null>(null)
const selectedEvent = ref<Event | null>(null)
const eventRemarks = ref('')
const dataLoaded = ref(false)

// Computed
const loading = computed(() => attendanceStore.loading || eventStore.loading)
const events = computed(() => eventStore.events)
const attendanceMembers = computed(() => attendanceStore.attendances)

// Categorize and sort events (exclude Morning Satsang — handled on its own page)
const categorizedEvents = computed(() => {
  const ongoing: Event[] = []
  const upcoming: Event[] = []
  const past: Event[] = []

  events.value
    .filter(event => {
      const cat = (event.category ?? '').toLowerCase()
      const name = (event.event_name ?? '').toLowerCase()
      // Exclude by category OR by name pattern (covers events created before category was set)
      return cat !== 'morning satsang' && !name.includes('morning satsang')
    })
    .forEach(event => {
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
  attendanceStore.setSelectedEvent(event)
  eventRemarks.value = '' // Reset remarks when event changes
  
  try {
    const response = await attendanceStore.fetchAttendances()
    if (!response.success) {
      messageStore.showMessage(response.message || 'Failed to fetch attendance data', 'error')
    }
    dataLoaded.value = true
  } catch (error) {
    console.error('Error fetching attendance:', error)
    messageStore.showMessage('Failed to fetch attendance data', 'error')
  }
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

const handleSave = async (result: SaveResult) => {
  if (result.success) {
    let message = result.message || 'Attendance saved successfully'
    
    if (result.newRecords && result.existingRecords) {
      // Both new and updated records
      message = `Attendance saved successfully: ${result.newRecords} new records created, ${result.existingRecords} records updated`
    } else if (result.newRecords && !result.existingRecords) {
      // Only new records
      message = `Attendance saved successfully: ${result.newRecords} new records created`
    } else if (!result.newRecords && result.existingRecords) {
      // Only updated records
      message = `Attendance saved successfully: ${result.existingRecords} records updated`
    }
    
    messageStore.showMessage(message, 'success')
    // No fetchAttendances() here — saveAttendance() already does it internally
  } else {
    messageStore.showMessage(result.message || 'Failed to save attendance', 'error')
  }
}

const handleError = (message: string) => {
  messageStore.showMessage(message, 'error')
}

const fetchAttendance = async () => {
  if (!selectedEventId.value) {
    console.warn('No event selected')
    return
  }

  try {
    const result = await attendanceStore.fetchAttendances()
    if (result.success && result.data) {
      attendanceStore.setAttendances(result.data)
    } else {
      console.error('Error fetching attendance data:', result?.message)
      messageStore.showMessage(result?.message || 'Failed to fetch attendance data', 'error')
    }
  } catch (error) {
    console.error('Error in fetchAttendance:', error)
    messageStore.showMessage('Failed to fetch attendance data', 'error')
  }
}

interface SaveResult {
  success: boolean
  message: string
  error?: any
  newRecords?: number
  existingRecords?: number
  totalRecords?: number
  invalidRecords?: any[]
}
</script>