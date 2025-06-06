<template>
  <div class="attendance-list">
    <!-- Search and Save Section -->
    <v-row class="mb-4">
      <v-col cols="12" sm="3">
        <v-text-field
          v-model="search"
          label="Search members"
          prepend-inner-icon="mdi-magnify"
          variant="outlined"
          density="comfortable"
          hide-details
        />
      </v-col>
      <v-col cols="12" sm="3">
        <v-select
          v-model="genderFilter"
          :items="genderOptions"
          label="Filter by Gender"
          variant="outlined"
          density="comfortable"
          hide-details
          clearable
        />
      </v-col>
      <v-col cols="12" sm="3">
        <v-select
          v-model="statusFilter"
          :items="statusOptions"
          label="Filter by Status"
          variant="outlined"
          density="comfortable"
          hide-details
          clearable
        />
      </v-col>
      <v-col cols="12" sm="3" class="d-flex justify-end">
        <v-btn
          color="primary"
          :loading="loading"
          :disabled="!hasChanges"
          @click="handleSave"
        >
          <v-icon start>mdi-content-save</v-icon>
          Save Attendance
        </v-btn>
      </v-col>
    </v-row>

    <!-- Desktop View -->
    <v-data-table
      v-if="$vuetify.display.mdAndUp"
      :headers="headers"
      :items="filteredMembers"
      :search="search"
      :loading="loading"
      class="elevation-1"
    >
      <!-- Member Name -->
      <template v-slot:item.full_name="{ item }">
        <div>
          <div class="font-weight-medium">{{ item.full_name }}</div>
          <div class="text-caption text-medium-emphasis">{{ item.gender }}</div>
        </div>
      </template>

      <!-- Attendance Status -->
      <template v-slot:item.attendance_status="{ item }">
        <v-select
          v-model="item.attendance_status"
          :items="statusOptions"
          variant="outlined"
          density="compact"
          hide-details
          @update:model-value="handleStatusChange(item)"
        />
      </template>

      <!-- Time -->
      <template v-slot:item.attendance_time="{ item }">
        <v-text-field
          v-model="item.attendance_time"
          type="time"
          variant="outlined"
          density="compact"
          hide-details
          :disabled="item.attendance_status === 'Absent'"
          @update:model-value="handleTimeChange(item)"
        />
      </template>

      <!-- Current Status -->
      <template v-slot:item.event_status="{ item }">
        <v-chip
          :color="getStatusColor(item.attendance_status)"
          size="small"
        >
          {{ item.attendance_status }}
        </v-chip>
      </template>
    </v-data-table>

    <!-- Mobile View -->
    <div v-else>
      <v-card
        v-for="member in filteredMembers"
        :key="member.member_id"
        class="mb-4"
        variant="outlined"
      >
        <v-card-text>
          <div class="d-flex justify-space-between align-center mb-2">
            <div>
              <div class="text-h6">{{ member.full_name }}</div>
              <div class="text-caption">{{ member.gender }}</div>
            </div>
          </div>

          <v-select
            v-model="member.attendance_status"
            :items="statusOptions"
            label="Attendance Status"
            variant="outlined"
            density="comfortable"
            class="mb-2"
            @update:model-value="handleStatusChange(member)"
          />

          <v-text-field
            v-model="member.attendance_time"
            type="time"
            label="Time"
            variant="outlined"
            density="comfortable"
            class="mb-2"
            :disabled="member.attendance_status === 'Absent'"
            @update:model-value="handleTimeChange(member)"
          />

          <div class="d-flex align-center">
            <span class="text-caption mr-2">Current Status:</span>
            <v-chip
              :color="getStatusColor(member.attendance_status)"
              size="small"
            >
              {{ member.attendance_status }}
            </v-chip>
          </div>
        </v-card-text>
      </v-card>
    </div>

    <!-- Empty State -->
    <v-alert
      v-if="!loading && filteredMembers.length === 0"
      type="info"
      variant="tonal"
      class="mt-4"
    >
      No members found matching your search criteria.
    </v-alert>

    <!-- Snackbar for messages -->
    <v-snackbar
      v-model="snackbar"
      :color="snackbarColor"
      :timeout="3000"
      location="top"
    >
      {{ snackbarMessage }}
    </v-snackbar>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { AttendanceWithMember } from '@/stores/attendance'
import { useAttendanceStore } from '@/stores/attendance'

const props = defineProps<{
  members: AttendanceWithMember[]
  loading?: boolean
  eventId: string
  eventDate: string
}>()

interface SaveResult {
  success: boolean
  message: string
  error?: any
  newRecords?: number
  existingRecords?: number
  totalRecords?: number
  invalidRecords?: any[]
}

const emit = defineEmits<{
  (e: 'save', result: SaveResult): void
  (e: 'error', message: string): void
}>()

const store = useAttendanceStore()

// State
const search = ref('')
const genderFilter = ref<string | null>(null)
const statusFilter = ref<string | null>(null)
const editedItems = ref<AttendanceWithMember[]>([])
const snackbar = ref(false)
const snackbarMessage = ref('')
const snackbarColor = ref<'success' | 'error'>('success')
const loading = ref(false)

// Watch for gender filter changes
watch(genderFilter, async (newValue) => {
  console.log('Gender filter changed:', newValue)
  store.genderFilter = newValue
  await store.fetchAttendances()
}, { immediate: true })

// Also watch for store's gender filter changes
watch(() => store.genderFilter, (newValue) => {
  console.log('Store gender filter changed:', newValue)
  if (genderFilter.value !== newValue) {
    genderFilter.value = newValue
  }
})

// Constants
const statusOptions = ['Present on Vardi', 'Present', 'Absent']
const genderOptions = [
  { title: 'Male', value: 'male' },
  { title: 'Female', value: 'female' }
]
const headers = [
  { title: 'Member', key: 'full_name' },
  { title: 'Attendance Status', key: 'attendance_status' },
  { title: 'Time', key: 'attendance_time' },
  { title: 'Current Status', key: 'event_status' }
]

// Computed
const filteredMembers = computed(() => {
  let filtered = props.members

  // Apply search filter
  if (search.value) {
    const searchLower = search.value.toLowerCase()
    filtered = filtered.filter(member => 
      member.full_name.toLowerCase().includes(searchLower) ||
      member.gender.toLowerCase().includes(searchLower)
    )
  }

  // Apply gender filter
  if (genderFilter.value) {
    filtered = filtered.filter(member => member.gender === genderFilter.value)
  }

  // Apply status filter
  if (statusFilter.value) {
    filtered = filtered.filter(member => member.attendance_status === statusFilter.value)
  }

  return filtered
})

const hasChanges = computed(() => editedItems.value.length > 0)

// Methods
const getStatusColor = (status: string) => {
  switch (status) {
    case 'Present on Vardi':
      return 'success'
    case 'Present':
      return 'primary'
    case 'Absent':
      return 'error'
    default:
      return 'grey'
  }
}

const handleStatusChange = (item: AttendanceWithMember) => {
  const existingIndex = editedItems.value.findIndex(
    edited => edited.member_id === item.member_id
  )

  // Ensure all required fields are set
  const updatedItem = {
    ...item,
    member_id: item.member_id,
    event_id: props.eventId,
    attendance_date: props.eventDate,
    attendance_status: item.attendance_status || 'Absent',
    attendance_time: item.attendance_status === 'Absent' ? null : item.attendance_time || formatTime(new Date()),
    remarks: item.remarks || null
  }

  if (existingIndex === -1) {
    editedItems.value.push(updatedItem)
  } else {
    editedItems.value[existingIndex] = updatedItem
  }
}

const handleTimeChange = (item: AttendanceWithMember) => {
  const existingIndex = editedItems.value.findIndex(
    edited => edited.member_id === item.member_id
  )

  // Ensure all required fields are set
  const updatedItem = {
    ...item,
    member_id: item.member_id,
    event_id: props.eventId,
    attendance_date: props.eventDate,
    attendance_status: item.attendance_status || 'Present',
    attendance_time: item.attendance_time || formatTime(new Date()),
    remarks: item.remarks || null
  }

  if (existingIndex === -1) {
    editedItems.value.push(updatedItem)
  } else {
    editedItems.value[existingIndex] = updatedItem
  }
}

// Add formatTime helper function
const formatTime = (time: string | Date): string => {
  if (typeof time === 'string') {
    // If it's already in HH:mm format, convert to HH:mm:ss
    if (time.match(/^\d{2}:\d{2}$/)) {
      return `${time}:00`
    }
    return time
  }
  
  // Format Date object to HH:mm:ss
  return time.toLocaleTimeString('en-IN', { 
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

// Add type guard for attendance status
const isAbsent = (status: string): boolean => status === 'Absent'

const handleSave = async () => {
  if (!hasChanges.value) return

  try {
    loading.value = true
    const recordsToSave = editedItems.value.map(item => ({
      ...item,
      attendance_date: props.eventDate
    }))

    const result = await store.saveAttendance(recordsToSave)
    emit('save', result)
    
    if (result.success) {
      editedItems.value = []
    }
  } catch (err) {
    console.error('Error saving attendance:', err)
    emit('error', err instanceof Error ? err.message : 'Failed to save attendance')
  } finally {
    loading.value = false
  }
}

// Update validateRecords function
const validateRecords = (records: AttendanceWithMember[]) => {
  const validRecords = records.filter(item => {
    // Check all required fields
    const hasRequiredFields = 
    item.member_id && 
      item.event_id && 
    item.attendance_date && 
      item.attendance_status

    // Check time for non-absent status
    const hasValidTime = 
      isAbsent(item.attendance_status) || 
      (!isAbsent(item.attendance_status) && item.attendance_time)

    return hasRequiredFields && hasValidTime
  })

  if (validRecords.length !== records.length) {
    const invalidRecords = records.filter(item => {
      const missingFields = []
      if (!item.member_id) missingFields.push('member_id')
      if (!item.event_id) missingFields.push('event_id')
      if (!item.attendance_date) missingFields.push('attendance_date')
      if (!item.attendance_status) missingFields.push('attendance_status')
      if (!isAbsent(item.attendance_status) && !item.attendance_time) {
        missingFields.push('attendance_time')
      }
      return missingFields.length > 0
    })

    console.error('Invalid records found:', invalidRecords)
    return {
      isValid: false,
      message: `Please ensure all required fields are filled. Missing fields: ${invalidRecords.map(r => 
        `Member ${r.member_id}: ${!isAbsent(r.attendance_status) && !r.attendance_time ? 'time' : ''}`
      ).join(', ')}`,
      records: validRecords
    }
  }

  return {
    isValid: true,
    message: '',
    records: validRecords
  }
}

const showMessage = (message: string, type: 'success' | 'error' | 'info') => {
  snackbarMessage.value = message
  snackbarColor.value = type === 'error' ? 'error' : 'success'
  snackbar.value = true
}
</script>

<style scoped>
.attendance-list {
  width: 100%;
}
</style> 