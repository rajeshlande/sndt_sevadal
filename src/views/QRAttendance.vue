<template>
  <v-container fluid>
    <v-row>
      <v-col cols="12">
        <h1 class="text-h4 mb-4">QR Code Attendance</h1>
      </v-col>
    </v-row>

    <!-- Event Selection Section -->
    <v-row>
      <v-col cols="12">
        <v-card>
          <v-card-title>Select Event for QR Attendance</v-card-title>
          <v-card-text>
            <v-row>
              <v-col cols="12" md="6">
                <v-select
                  v-model="selectedEventId"
                  :items="groupedEventItems"
                  label="Select Event"
                  item-title="title"
                  item-value="event_id"
                  variant="outlined"
                  density="comfortable"
                  clearable
                  :loading="loading"
                  :disabled="loading"
                  :return-object="false"
                  @update:model-value="handleEventSelect"
                />
              </v-col>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="eventRemarks"
                  label="Event Remarks"
                  variant="outlined"
                  density="comfortable"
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

    <!-- Loading State -->
    <v-row v-if="loading && !selectedEventId">
      <v-col cols="12" class="d-flex flex-column align-center">
        <v-progress-circular
          indeterminate
          color="primary"
          size="64"
          class="mb-4"
        />
        <div class="text-h6 text-medium-emphasis">Loading events data...</div>
        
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

    <!-- QR Scanner Section -->
    <v-row v-if="selectedEventId && dataLoaded">
      <v-col cols="12">
        <!-- Scanner Instructions -->
        <v-card variant="tonal" color="primary" class="mb-4">
          <v-card-text>
            <div class="d-flex align-center">
              <v-icon class="mr-3" size="24">mdi-information</v-icon>
              <div>
                <strong>Ready to Scan!</strong> Click "Start QR Scanner" below to begin marking attendance for <strong>{{ selectedEvent?.event_name }}</strong>
                <div class="text-caption text-medium-emphasis mt-1">
                  Each scan will prompt for time confirmation before marking attendance
                </div>
              </div>
            </div>
          </v-card-text>
        </v-card>
        
        <QRScanner
          :event-id="selectedEventId as string"
          :event-date="selectedEvent?.event_date || ''"
          @attendance-marked="handleQRAttendanceMarked"
          @error="handleQRError"
        />
      </v-col>
    </v-row>

    <!-- Attendance Summary Section -->
    <v-row v-if="selectedEventId && dataLoaded && attendanceMembers.length > 0">
      <v-col cols="12">
        <v-card>
          <v-card-title class="d-flex align-center justify-space-between">
            <span>Attendance Summary</span>
            <v-chip
              :color="attendanceStats.present > 0 ? 'success' : 'default'"
              variant="tonal"
            >
              {{ attendanceStats.present }} Present
            </v-chip>
          </v-card-title>
          <v-card-text>
            <v-row>
              <v-col cols="12" md="4">
                <v-card variant="tonal" color="success">
                  <v-card-text class="text-center">
                    <div class="text-h4">{{ attendanceStats.present }}</div>
                    <div class="text-body-2">Present</div>
                  </v-card-text>
                </v-card>
              </v-col>
              <v-col cols="12" md="4">
                <v-card variant="tonal" color="error">
                  <v-card-text class="text-center">
                    <div class="text-h4">{{ attendanceStats.absent }}</div>
                    <div class="text-body-2">Absent</div>
                  </v-card-text>
                </v-card>
              </v-col>
              <v-col cols="12" md="4">
                <v-card variant="tonal" color="info">
                  <v-card-text class="text-center">
                    <div class="text-h4">{{ attendanceStats.total }}</div>
                    <div class="text-body-2">Total Members</div>
                  </v-card-text>
                </v-card>
              </v-col>
            </v-row>

            <!-- Recent QR Check-ins -->
            <v-divider class="my-4"></v-divider>
            <h3 class="text-h6 mb-3">Recent QR Check-ins</h3>
            <v-list density="compact">
              <v-list-item
                v-for="member in recentQRCheckins"
                :key="member.id"
                class="mb-2"
              >
                <template v-slot:prepend>
                  <v-avatar color="success" size="small">
                    <v-icon>mdi-qrcode</v-icon>
                  </v-avatar>
                </template>
                <v-list-item-title>{{ member.full_name }}</v-list-item-title>
                <v-list-item-subtitle>
                  {{ member.attendance_time }} • QR Scan
                </v-list-item-subtitle>
                <template v-slot:append>
                  <v-chip
                    color="success"
                    variant="tonal"
                    size="small"
                  >
                    Present
                  </v-chip>
                </template>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Loading State for Attendance -->
    <v-row v-else-if="loading && selectedEventId">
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

    <!-- Instructions Section -->
    <v-row v-if="!selectedEventId">
      <v-col cols="12">
        <v-card variant="tonal" color="info">
          <v-card-title class="d-flex align-center">
            <v-icon class="mr-2">mdi-qrcode-scan</v-icon>
            How to Use QR Attendance
          </v-card-title>
          <v-card-text>
            <v-row>
              <v-col cols="12" md="8">
                <h3 class="text-h6 mb-3">Quick Steps:</h3>
                <ol class="mb-4">
                  <li class="mb-2">
                    <strong>Select Event:</strong> Choose the event from the dropdown above
                  </li>
                  <li class="mb-2">
                    <strong>Start Scanner:</strong> Click "Start QR Scanner" to activate camera
                  </li>
                  <li class="mb-2">
                    <strong>Scan QR Codes:</strong> Point camera at member QR codes
                  </li>
                  <li class="mb-2">
                    <strong>Confirm Time:</strong> Choose current time or set custom time
                  </li>
                  <li class="mb-2">
                    <strong>Auto Mark:</strong> System automatically marks "Present on Vardi"
                  </li>
                  <li class="mb-2">
                    <strong>View Summary:</strong> Check real-time attendance below
                  </li>
                </ol>
              </v-col>
              <v-col cols="12" md="4">
                <v-card variant="outlined" class="h-100">
                  <v-card-text class="text-center">
                    <v-icon size="48" color="primary" class="mb-2">mdi-qrcode</v-icon>
                    <h4 class="text-h6 mb-2">QR Code Requirements</h4>
                    <ul class="text-start text-body-2">
                      <li>QR codes must be assigned to members</li>
                      <li>Clear, unobstructed QR codes</li>
                      <li>Good lighting conditions</li>
                      <li>Stable camera position</li>
                    </ul>
                  </v-card-text>
                </v-card>
              </v-col>
            </v-row>
            
            <v-divider class="my-4"></v-divider>
            
            <v-row>
              <v-col cols="12" md="6">
                <v-alert
                  type="info"
                  variant="tonal"
                  class="mb-3"
                >
                  <template v-slot:title>
                    <v-icon class="mr-2">mdi-cellphone</v-icon>
                    Mobile Device Tips
                  </template>
                  <ul class="text-body-2 mb-0">
                    <li>Enable camera permissions when prompted</li>
                    <li>Hold device steady for better scanning</li>
                    <li>Ensure good lighting on QR code</li>
                    <li>Use rear camera for better quality</li>
                  </ul>
                </v-alert>
              </v-col>
              <v-col cols="12" md="6">
                <v-alert
                  type="warning"
                  variant="tonal"
                  class="mb-3"
                >
                  <template v-slot:title>
                    <v-icon class="mr-2">mdi-alert-circle</v-icon>
                    Important Notes
                  </template>
                  <ul class="text-body-2 mb-0">
                    <li>Members must have QR codes ready</li>
                    <li>Each member can only be marked once per event</li>
                    <li>Attendance status: "Present on Vardi"</li>
                    <li>Manual time selection available if needed</li>
                  </ul>
                </v-alert>
              </v-col>
            </v-row>
            
            <v-alert
              type="success"
              variant="tonal"
              class="mt-3"
            >
              <template v-slot:title>
                <v-icon class="mr-2">mdi-lightbulb</v-icon>
                Pro Tip
              </template>
              For best results, ensure members have their QR codes printed clearly or displayed on mobile devices with good brightness.
            </v-alert>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useAttendanceStore } from '@/stores/attendance'
import { useEventsStore } from '@/stores/events'
import { useMessageStore } from '@/stores/message'
import { formatEventDate, getEventCategory } from '@/utils/dateUtils'
import type { Event } from '@/types/event'
import QRScanner from '@/components/attendance/QRScanner.vue'
import { triggerHaptic } from '@/utils/haptics'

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

  // Sort events within each category
  // For ongoing: sort by start time (earliest first)
  ongoing.sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime())
  
  // For upcoming: sort by date (soonest first)
  upcoming.sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime())
  
  // For past: sort by date (most recent first)
  past.sort((a, b) => new Date(b.event_date).getTime() - new Date(a.event_date).getTime())

  return { ongoing, upcoming, past }
})

// Group events for dropdown
const groupedEventItems = computed(() => {
  const items: any[] = []

  // Add ongoing events
  items.push(...categorizedEvents.value.ongoing.map(event => ({
    ...event,
    title: `${event.event_name} - ${formatEventDate(event.event_date)}`
  })))

  // Add upcoming events
  items.push(...categorizedEvents.value.upcoming.map(event => ({
    ...event,
    title: `${event.event_name} - ${formatEventDate(event.event_date)}`
  })))

  // Add past events
  items.push(...categorizedEvents.value.past.map(event => ({
    ...event,
    title: `${event.event_name} - ${formatEventDate(event.event_date)}`
  })))

  return items
})

// Attendance statistics
const attendanceStats = computed(() => {
  const present = attendanceMembers.value.filter(m => 
    m.attendance_status === 'Present' || m.attendance_status === 'Present on Vardi'
  ).length
  const absent = attendanceMembers.value.filter(m => 
    m.attendance_status === 'Absent'
  ).length
  const total = attendanceMembers.value.length

  return { present, absent, total }
})

// Recent QR check-ins (members checked in via QR)
const recentQRCheckins = computed(() => {
  return attendanceMembers.value
    .filter(m => 
      (m.attendance_status === 'Present' || m.attendance_status === 'Present on Vardi') &&
      m.check_in_method === 'qr_scan'
    )
    .slice(0, 10) // Show last 10 QR check-ins
    .sort((a, b) => {
      // Sort by check-in time (most recent first)
      const timeA = a.qr_scanned_at || a.attendance_time || ''
      const timeB = b.qr_scanned_at || b.attendance_time || ''
      return timeB.localeCompare(timeA)
    })
})

// Methods
const handleEventSelect = async (eventId: string | null) => {
  console.log('Selected event ID:', eventId)
  
  if (!eventId) {
    console.warn('No event selected or event ID is missing')
    selectedEvent.value = null
    attendanceStore.setSelectedEvent(null)
    dataLoaded.value = false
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

const handleQRAttendanceMarked = (result: any) => {
  triggerHaptic('success')
  messageStore.showMessage(`${result.memberName} marked as present via QR scan`, 'success')
  // Refresh attendance data to show updated list
  if (selectedEventId.value) {
    handleEventSelect(selectedEventId.value)
  }
}

const handleQRError = (message: string) => {
  triggerHaptic('error')
  messageStore.showMessage(message, 'error')
}

// Initialize data
onMounted(async () => {
  await eventStore.fetchEvents()
})
</script>

<style scoped>
.qr-attendance {
  max-width: 1200px;
  margin: 0 auto;
}
</style>
