<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useEventsStore } from '@/stores/events'
import type { EventWithMetadata, EventStatus } from '@/types/event'
import EventForm from '@/components/events/EventForm.vue'
import { formatDateIST } from '@/utils/dateUtils'
import { supabase } from '@/lib/supabase'

const eventsStore = useEventsStore()
const showEventDialog = ref(false)
const editingEvent = ref(false)
const event = ref<EventWithMetadata>({
  event_id: '',
  event_name: '',
  event_date: '',
  location: '',
  created_by: '',
  created_at: '',
  updated_at: '',
  formatted_date: '',
  status: 'upcoming',
  remarks: '',
  category: 'other'
})
const valid = ref(true)
const search = ref('')
const statusFilter = ref('All')
const typeFilter = ref('All')
const showDeleteDialog = ref(false)
const selectedEventId = ref<string | null>(null)
const error = ref<string | null>(null)
const successMessage = ref('')
const deleteDialog = ref(false)
const creatorName = ref('')

// Add view mode state
const viewMode = ref<'table' | 'cards'>('table')

// Add error handling for store operations
watch(() => eventsStore.error, (newError) => {
  if (newError) {
    error.value = newError
    console.error('Store error:', newError)
  }
}, { immediate: true })

// Initialize events when component mounts
onMounted(async () => {
  try {
    await eventsStore.fetchEvents()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to load events'
    console.error('Failed to load events:', err)
  }
})

const headers = [
  { title: 'Event Name', key: 'event_name' },
  { title: 'Date', key: 'formatted_date', sortable: true },
  { title: 'Location', key: 'location' },
  { title: 'Category', key: 'category' },
  { title: 'Status', key: 'status' },
  { title: 'Actions', key: 'actions', sortable: false }
]

const loading = computed(() => eventsStore.loading)
const events = computed(() => eventsStore.events)

// Add computed properties for categorized events
const ongoingEvents = computed(() => {
  return eventsStore.sortedEvents.filter((event: EventWithMetadata) => event.status === 'ongoing')
})

const upcomingEvents = computed(() => {
  return eventsStore.sortedEvents.filter((event: EventWithMetadata) => event.status === 'upcoming')
})

const pastEvents = computed(() => {
  return eventsStore.sortedEvents.filter((event: EventWithMetadata) => event.status === 'past')
})

interface UserData {
  full_name: string | null
}

const editEvent = async (eventToEdit: EventWithMetadata) => {
  try {
    // Only fetch creator's name if created_by exists
    if (eventToEdit.created_by) {
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('full_name')
        .eq('id', eventToEdit.created_by)
        .single<UserData>()

      if (userError) {
        console.error('Error fetching creator name:', userError)
        creatorName.value = 'Unknown'
      } else if (userData) {
        creatorName.value = userData.full_name || 'Unknown'
      } else {
        creatorName.value = 'Unknown'
      }
    } else {
      creatorName.value = 'Unknown'
    }

    editingEvent.value = true
    event.value = {
      ...eventToEdit,
      formatted_date: eventToEdit.formatted_date || formatDateIST(eventToEdit.event_date)
    }
    showEventDialog.value = true
    valid.value = true
  } catch (err) {
    console.error('Error preparing event edit:', err)
    error.value = err instanceof Error ? err.message : 'Failed to prepare event edit'
  }
}

const formRef = ref()

const saveEvent = async () => {
  if (!valid.value) return

  try {
    if (editingEvent.value) {
      const updateData = {
        event_id: event.value.event_id,
        event_name: event.value.event_name,
        event_date: event.value.event_date,
        location: event.value.location || undefined,
        remarks: event.value.remarks || undefined,
        category: event.value.category
      }
      await eventsStore.updateEvent(updateData.event_id, updateData)
    } else {
      const eventData = {
        event_name: event.value.event_name,
        event_date: event.value.event_date,
        location: event.value.location || undefined,
        remarks: event.value.remarks || undefined,
        category: event.value.category
      }
      await eventsStore.createEvent(eventData)
    }
    showEventDialog.value = false
    event.value = {
      event_id: '',
      event_name: '',
      event_date: '',
      location: '',
      created_by: '',
      created_at: '',
      updated_at: '',
      formatted_date: '',
      status: 'upcoming',
      remarks: '',
      category: 'other'
    }
    editingEvent.value = false
    valid.value = true
    successMessage.value = 'Event saved successfully'
    setTimeout(() => {
      successMessage.value = ''
    }, 3000)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to save event'
    console.error('Failed to save event:', err)
  }
}

// Add helper functions for status display
const getStatusColor = (status: EventStatus): string => {
  switch (status) {
    case 'ongoing':
      return 'success'
    case 'upcoming':
      return 'primary'
    case 'past':
      return 'grey'
    default:
      return 'grey'
  }
}

const getStatusIcon = (status: EventStatus): string => {
  switch (status) {
    case 'ongoing':
      return 'mdi-calendar-clock'
    case 'upcoming':
      return 'mdi-calendar'
    case 'past':
      return 'mdi-calendar-check'
    default:
      return 'mdi-calendar'
  }
}

const deleteEvent = async (eventId: string) => {
  selectedEventId.value = eventId
  showDeleteDialog.value = true
}

const confirmDelete = async () => {
  if (!selectedEventId.value) return
  await eventsStore.deleteEvent(selectedEventId.value)
  selectedEventId.value = null
  showDeleteDialog.value = false
  successMessage.value = 'Event deleted successfully'
  setTimeout(() => {
    successMessage.value = ''
  }, 3000)
}

// Add computed property for filtered events
const filteredEvents = computed(() => {
  let filtered = eventsStore.sortedEvents

  // Apply search filter
  if (search.value) {
    const searchTerm = search.value.toLowerCase()
    filtered = filtered.filter(event => 
      event.event_name.toLowerCase().includes(searchTerm) ||
      event.location?.toLowerCase().includes(searchTerm) ||
      event.status?.toLowerCase().includes(searchTerm)
    )
  }

  // Apply status filter
  if (statusFilter.value !== 'All') {
    filtered = filtered.filter(event => event.status === statusFilter.value)
  }

  return filtered
})

const handleEventSuccess = () => {
  successMessage.value = 'Event saved successfully'
  setTimeout(() => {
    successMessage.value = ''
  }, 3000)
}

const handleEventError = (error: string) => {
  console.error('Event error:', error)
}

// Add helper function for category colors
const getCategoryColor = (category: string): string => {
  switch (category) {
    case 'Satsang':
      return 'primary'
    case 'Sevadal Training Camp':
      return 'success'
    case 'Samagam':
      return 'info'
    case 'Blood Donation Camp':
      return 'error'
    case 'Swatchata Abhiyan':
      return 'warning'
    case 'other':
      return 'grey'
    default:
      return 'grey'
  }
}
</script>

<template>
  <v-container fluid class="pa-4">
    <!-- Error Message -->
    <v-alert v-if="error" type="error" dismissible @input="error = null">
      {{ error }}
    </v-alert>

    <!-- Success Message -->
    <v-alert
      v-if="successMessage"
      type="success"
      class="mb-4"
      closable
      @click:close="successMessage = ''"
    >
      {{ successMessage }}
    </v-alert>

    <!-- Header Section -->
    <div class="d-flex justify-space-between align-center mb-6">
      <h1 class="text-h4 font-weight-bold">Events</h1>
      <EventForm
        @success="handleEventSuccess"
        @error="handleEventError"
      />
    </div>

    <v-row>
      <!-- Main Content -->
      <v-col cols="12" md="8">
        <!-- Event Filters Card -->
        <v-card elevation="2" class="mb-4">
          <v-card-title class="text-h6">
            <v-icon icon="mdi-filter" class="me-2"></v-icon>
            Filter Events
          </v-card-title>
          <v-card-text>
            <v-row>
              <v-col cols="12" md="4">
                <v-text-field
                  v-model="search"
                  prepend-inner-icon="mdi-magnify"
                  label="Search events"
                  variant="outlined"
                  density="comfortable"
                  hide-details
                ></v-text-field>
              </v-col>
              <v-col cols="12" md="4">
                <v-select
                  v-model="statusFilter"
                  label="Status"
                  :items="['All', 'Upcoming', 'Ongoing', 'Completed']"
                  variant="outlined"
                  density="comfortable"
                  hide-details
                ></v-select>
              </v-col>
              <v-col cols="12" md="4" class="d-flex align-center">
                <v-btn-toggle
                  v-model="viewMode"
                  mandatory
                  color="primary"
                  class="ml-auto"
                >
                  <v-btn value="table" icon="mdi-table" />
                  <v-btn value="cards" icon="mdi-view-grid" />
                </v-btn-toggle>
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>

        <!-- Desktop Table View -->
        <v-data-table
          v-if="viewMode === 'table' && $vuetify.display.mdAndUp"
          :headers="headers"
          :items="filteredEvents"
          :loading="loading"
          :items-per-page="10"
          class="elevation-1"
        >
          <template v-slot:item.category="{ item }">
            <v-chip
              :color="getCategoryColor(item.category)"
              size="small"
            >
              {{ item.category }}
            </v-chip>
          </template>

          <template v-slot:item.status="{ item }">
            <v-chip
              :color="getStatusColor(item.status)"
              size="small"
            >
              {{ item.status }}
            </v-chip>
          </template>

          <template v-slot:item.actions="{ item }">
            <v-btn
              icon="mdi-pencil"
              variant="text"
              size="small"
              color="primary"
              @click="editEvent(item)"
            />
            <v-btn
              icon="mdi-delete"
              variant="text"
              size="small"
              color="error"
              @click="deleteEvent(item.event_id)"
            />
          </template>

          <template #no-data>
            <v-alert
              type="info"
              variant="tonal"
              class="ma-4"
              border="start"
            >
              <template v-if="search || statusFilter !== 'All'">
                No events found matching your filters
              </template>
              <template v-else>
                No events available. Create a new event to get started.
              </template>
            </v-alert>
          </template>
        </v-data-table>

        <!-- Mobile Card View -->
        <template v-else>
          <!-- Ongoing Events -->
          <v-row v-if="ongoingEvents.length > 0">
            <v-col cols="12">
              <h2 class="text-h5 mb-4">
                <v-icon color="success" class="me-2">mdi-calendar-clock</v-icon>
                Ongoing Events
              </h2>
              <v-row>
                <v-col v-for="event in ongoingEvents" :key="event.event_id" cols="12" md="6" lg="4">
                  <v-card>
                    <v-card-title class="d-flex align-center">
                      {{ event.event_name }}
                      <v-chip
                        size="small"
                        color="success"
                        class="ml-2"
                        :prepend-icon="getStatusIcon(event.status)"
                      >
                        {{ event.status }}
                      </v-chip>
                    </v-card-title>
                    <v-card-text>
                      <div class="d-flex align-center mb-2">
                        <v-icon class="me-2">mdi-calendar</v-icon>
                        {{ event.formatted_date }}
                      </div>
                      <div v-if="event.location" class="d-flex align-center mb-2">
                        <v-icon class="me-2">mdi-map-marker</v-icon>
                        {{ event.location }}
                      </div>
                      <div class="d-flex align-center mb-2">
                        <v-icon class="me-2">mdi-tag</v-icon>
                        <v-chip
                          size="small"
                          :color="getCategoryColor(event.category)"
                        >
                          {{ event.category }}
                        </v-chip>
                      </div>
                      <div v-if="event.remarks" class="mt-2">
                        <v-icon class="me-2">mdi-note-text</v-icon>
                        {{ event.remarks }}
                      </div>
                    </v-card-text>
                    <v-card-actions>
                      <v-spacer />
                      <v-btn
                        icon
                        size="small"
                        color="primary"
                        @click="editEvent(event)"
                        class="me-2"
                      >
                        <v-icon>mdi-pencil</v-icon>
                      </v-btn>
                      <v-btn
                        icon
                        size="small"
                        color="error"
                        @click="deleteEvent(event.event_id)"
                      >
                        <v-icon>mdi-delete</v-icon>
                      </v-btn>
                    </v-card-actions>
                  </v-card>
                </v-col>
              </v-row>
            </v-col>
          </v-row>

          <!-- Upcoming Events -->
          <v-row v-if="upcomingEvents.length > 0">
            <v-col cols="12">
              <h2 class="text-h5 mb-4">
                <v-icon color="primary" class="me-2">mdi-calendar</v-icon>
                Upcoming Events
              </h2>
              <v-row>
                <v-col v-for="event in upcomingEvents" :key="event.event_id" cols="12" md="6" lg="4">
                  <v-card>
                    <v-card-title class="d-flex align-center">
                      {{ event.event_name }}
                      <v-chip
                        size="small"
                        color="primary"
                        class="ml-2"
                        :prepend-icon="getStatusIcon(event.status)"
                      >
                        {{ event.status }}
                      </v-chip>
                    </v-card-title>
                    <v-card-text>
                      <div class="d-flex align-center mb-2">
                        <v-icon class="me-2">mdi-calendar</v-icon>
                        {{ event.formatted_date }}
                      </div>
                      <div v-if="event.location" class="d-flex align-center">
                        <v-icon class="me-2">mdi-map-marker</v-icon>
                        {{ event.location }}
                      </div>
                      <div v-if="event.remarks" class="mt-2">
                        <v-icon class="me-2">mdi-note-text</v-icon>
                        {{ event.remarks }}
                      </div>
                    </v-card-text>
                    <v-card-actions>
                      <v-spacer />
                      <v-btn
                        icon
                        size="small"
                        color="primary"
                        @click="editEvent(event)"
                        class="me-2"
                      >
                        <v-icon>mdi-pencil</v-icon>
                      </v-btn>
                      <v-btn
                        icon
                        size="small"
                        color="error"
                        @click="deleteEvent(event.event_id)"
                      >
                        <v-icon>mdi-delete</v-icon>
                      </v-btn>
                    </v-card-actions>
                  </v-card>
                </v-col>
              </v-row>
            </v-col>
          </v-row>

          <!-- Past Events -->
          <v-row v-if="pastEvents.length > 0">
            <v-col cols="12">
              <h2 class="text-h5 mb-4">
                <v-icon color="grey" class="me-2">mdi-calendar-check</v-icon>
                Past Events
              </h2>
              <v-row>
                <v-col v-for="event in pastEvents" :key="event.event_id" cols="12" md="6" lg="4">
                  <v-card>
                    <v-card-title class="d-flex align-center">
                      {{ event.event_name }}
                      <v-chip
                        size="small"
                        color="grey"
                        class="ml-2"
                        :prepend-icon="getStatusIcon(event.status)"
                      >
                        {{ event.status }}
                      </v-chip>
                    </v-card-title>
                    <v-card-text>
                      <div class="d-flex align-center mb-2">
                        <v-icon class="me-2">mdi-calendar</v-icon>
                        {{ event.formatted_date }}
                      </div>
                      <div v-if="event.location" class="d-flex align-center">
                        <v-icon class="me-2">mdi-map-marker</v-icon>
                        {{ event.location }}
                      </div>
                      <div v-if="event.remarks" class="mt-2">
                        <v-icon class="me-2">mdi-note-text</v-icon>
                        {{ event.remarks }}
                      </div>
                    </v-card-text>
                    <v-card-actions>
                      <v-spacer />
                      <v-btn
                        icon
                        size="small"
                        color="primary"
                        @click="editEvent(event)"
                        class="me-2"
                      >
                        <v-icon>mdi-pencil</v-icon>
                      </v-btn>
                      <v-btn
                        icon
                        size="small"
                        color="error"
                        @click="deleteEvent(event.event_id)"
                      >
                        <v-icon>mdi-delete</v-icon>
                      </v-btn>
                    </v-card-actions>
                  </v-card>
                </v-col>
              </v-row>
            </v-col>
          </v-row>

          <!-- No Events -->
          <v-row v-if="!ongoingEvents.length && !upcomingEvents.length && !pastEvents.length">
            <v-col cols="12">
              <v-alert
                type="info"
                variant="tonal"
                class="mb-4"
                border="start"
              >
                <template v-slot:title>No Events Found</template>
                There are no events to display. Create a new event to get started.
              </v-alert>
            </v-col>
          </v-row>
        </template>
      </v-col>
      <v-col cols="12" md="4">
        <!-- Event Dialog -->
        <v-dialog
          v-model="showEventDialog"
          width="600"
          persistent
        >
          <v-card>
            <v-card-title>
              <span class="text-h5">{{ editingEvent ? 'Edit Event' : 'New Event' }}</span>
            </v-card-title>
            <v-card-text>
              <v-form
                ref="formRef"
                v-model="valid"
              >
                <v-text-field
                  v-model="event.event_name"
                  label="Event Name"
                  required
                  :rules="[(v) => !!v || 'Event name is required']"
                  variant="outlined"
                ></v-text-field>

                <v-text-field
                  v-model="event.event_date"
                  label="Event Date"
                  type="date"
                  required
                  :rules="[(v) => !!v || 'Event date is required']"
                  variant="outlined"
                ></v-text-field>

                <v-text-field
                  v-model="event.location"
                  label="Location"
                  variant="outlined"
                ></v-text-field>

                <v-select
                  v-model="event.category"
                  label="Category"
                  :items="[
                    { title: 'Satsang', value: 'Satsang' },
                    { title: 'Sevadal Training Camp', value: 'Sevadal Training Camp' },
                    { title: 'Samagam', value: 'Samagam' },
                    { title: 'Blood Donation Camp', value: 'Blood Donation Camp' },
                    { title: 'Swatchata Abhiyan', value: 'Swatchata Abhiyan' },
                    { title: 'Other', value: 'other' }
                  ]"
                  item-title="title"
                  item-value="value"
                  variant="outlined"
                ></v-select>

                <v-textarea
                  v-model="event.remarks"
                  label="Remarks"
                  variant="outlined"
                  rows="3"
                ></v-textarea>

                <!-- Additional fields for edit mode -->
                <template v-if="editingEvent">
                  <v-divider class="my-4"></v-divider>
                  <div class="text-subtitle-1 mb-2">Additional Information</div>
                  
                  <v-text-field
                    v-model="creatorName"
                    label="Created By"
                    readonly
                    variant="outlined"
                  />

                  <v-text-field
                    v-model="event.created_at"
                    label="Created At"
                    readonly
                    variant="outlined"
                  />

                  <v-text-field
                    v-model="event.updated_at"
                    label="Last Updated"
                    readonly
                    variant="outlined"
                  />
                </template>
              </v-form>
            </v-card-text>
            <v-card-actions>
              <v-spacer></v-spacer>
              <v-btn
                color="secondary"
                variant="text"
                @click="showEventDialog = false"
              >
                Cancel
              </v-btn>
              <v-btn
                color="primary"
                variant="text"
                @click="saveEvent"
                :disabled="!valid"
              >
                {{ editingEvent ? 'Update' : 'Create' }}
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-dialog>

        <!-- Delete Confirmation Dialog -->
        <v-dialog v-model="deleteDialog" max-width="400px">
          <v-card>
            <v-card-title class="text-h5">Delete Event</v-card-title>
            <v-card-text>
              Are you sure you want to delete this event? This action cannot be undone.
            </v-card-text>
            <v-card-actions>
              <v-spacer></v-spacer>
              <v-btn
                color="grey-darken-1"
                variant="text"
                @click="deleteDialog = false"
              >
                Cancel
              </v-btn>
              <v-btn
                color="error"
                variant="text"
                @click="confirmDelete"
              >
                Delete
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-dialog>
      </v-col>
    </v-row>
  </v-container>
</template>

<style scoped>
.v-data-table {
  background: transparent !important;
}

.v-btn-toggle {
  border: 1px solid rgba(var(--v-theme-on-surface), 0.12);
  border-radius: 4px;
}
</style>