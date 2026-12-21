<template>
  <div class="attendance-list">
    <!-- Search and Save Section -->
    <v-row class="mb-4">
      <v-col cols="12" sm="3" :class="$vuetify.display.xs || $vuetify.display.sm ? 'filter-mobile-full-width' : ''" style="max-width: 150px; min-width: 110px;">
        <v-text-field
          v-model="search"
          label="Search members"
          prepend-inner-icon="mdi-magnify"
          variant="outlined"
          density="comfortable"
          hide-details
          :style="$vuetify.display.xs || $vuetify.display.sm ? 'width: 100%' : 'min-width: 110px; max-width: 150px;'"
        />
      </v-col>
      <v-col cols="12" sm="3" :class="$vuetify.display.xs || $vuetify.display.sm ? 'filter-mobile-full-width' : ''" style="max-width: 150px; min-width: 110px;">
        <v-select
          v-model="genderFilter"
          :items="genderOptions"
          label="Filter by Gender"
          variant="outlined"
          density="comfortable"
          hide-details
          clearable
          :style="$vuetify.display.xs || $vuetify.display.sm ? 'width: 100%' : 'min-width: 110px; max-width: 150px;'"
        />
      </v-col>
      <v-col cols="12" sm="3" :class="$vuetify.display.xs || $vuetify.display.sm ? 'filter-mobile-full-width' : ''" style="max-width: 150px; min-width: 110px;">
        <v-select
          v-model="statusFilter"
          :items="statusOptions"
          label="Filter by Status"
          variant="outlined"
          density="comfortable"
          hide-details
          clearable
          multiple
          :style="$vuetify.display.xs || $vuetify.display.sm ? 'width: 100%' : 'min-width: 110px; max-width: 150px;'"
        />
      </v-col>
      <v-col cols="12" sm="3" :class="$vuetify.display.xs || $vuetify.display.sm ? 'filter-mobile-full-width' : ''" style="max-width: 180px; min-width: 120px;">
        <v-select
          v-model="sevaGroupFilter"
          :items="sevaGroupOptions"
          label="Filter by Seva Group"
          variant="outlined"
          density="comfortable"
          hide-details
          clearable
          multiple
          :style="$vuetify.display.xs || $vuetify.display.sm ? 'width: 100%' : 'min-width: 120px; max-width: 180px;'"
        />
      </v-col>
      <v-col v-if="$vuetify.display.mdAndUp" cols="12" sm="3" class="d-flex justify-end">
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
     :items-per-page="25" no-data-text="Nothing here yet — change filters or add data">
      <!-- Member Name -->
      <template v-slot:item.full_name="{ item }">
        <div>
          <div class="font-weight-medium">{{ item.full_name }}</div>
          <div class="text-caption text-medium-emphasis d-flex align-center">
            <v-icon small class="mr-1" role="img" :aria-label="item.gender || 'Unspecified'">{{ item.gender === 'Male' ? 'mdi-gender-male' : 'mdi-gender-female' }}</v-icon>
            {{ item.gender }}
            <template v-if="(item as any).designation">
              <v-divider vertical class="mx-2" />
              {{ (item as any).designation }}
            </template>
            <template v-if="(item as any).group_local">
              <v-divider vertical class="mx-2" />
              {{ (item as any).group_local }}
            </template>
          </div>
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

      <!-- Seva Group -->
      <template v-slot:item.group_local="{ item }">
        <v-chip
          color="primary"
          variant="tonal"
          size="small"
          v-if="item.group_local"
        >
          {{ item.group_local }}
        </v-chip>
        <span v-else>N/A</span>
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
              <div class="text-caption">
                {{ member.gender }}
              </div>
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
            <v-chip
              v-if="member.group_local"
              color="primary"
              variant="tonal"
              size="small"
              class="ml-2"
              style="vertical-align: middle;"
            >
              {{ member.group_local }}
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

    <!-- Floating Save Button for Mobile -->
    <v-fab
      v-if="$vuetify.display.xs || $vuetify.display.sm"
      color="primary"
      icon="mdi-content-save"
      :loading="loading"
      :disabled="!hasChanges"
      class="mobile-save-fab"
      @click="handleSave"
    >
      <v-icon>mdi-content-save</v-icon>
      <v-tooltip activator="parent" location="start">
        Save Attendance
      </v-tooltip>
    </v-fab>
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
const statusFilter = ref<string[]>([])
const sevaGroupFilter = ref<string[]>([])
const editedItems = ref<AttendanceWithMember[]>([])
const snackbar = ref(false)
const snackbarMessage = ref('')
const snackbarColor = ref<'success' | 'error'>('success')
const loading = ref(false)
const isSaving = ref(false) // prevents re-entrant saves

// Watch for gender filter changes
watch(genderFilter, async (newValue) => {
  console.log('Gender filter changed:', newValue)
  editedItems.value = []        // discard stale pending edits from previous filter view
  store.genderFilter = newValue
  await store.fetchAttendances()
})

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
  { title: 'Seva Group', key: 'group_local' },
  { title: 'Attendance Status', key: 'attendance_status' },
  { title: 'Time', key: 'attendance_time' },
  { title: 'Current Status', key: 'event_status' }
]

// Compute unique seva group options from members
const sevaGroupOptions = computed(() => {
  const groups = new Set(props.members.map(m => m.group_local).filter(Boolean))
  return Array.from(groups).map(g => ({ title: g as string, value: g as string }))
})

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

  // Apply status filter (multiple)
  if (statusFilter.value && statusFilter.value.length > 0) {
    filtered = filtered.filter(member => statusFilter.value.includes(member.attendance_status))
  }

  // Apply seva group filter (now supports multiple)
  if (sevaGroupFilter.value && sevaGroupFilter.value.length > 0) {
    filtered = filtered.filter(member => sevaGroupFilter.value.includes(member.group_local || ''))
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

  // Ensure all required fields are set, including the original id
  const updatedItem = {
    ...item,
    id: item.id, // Explicitly preserve the original id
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

  // Ensure all required fields are set, including the original id
  const updatedItem = {
    ...item,
    id: item.id, // Explicitly preserve the original id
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
  if (!hasChanges.value || isSaving.value) return

  try {
    loading.value = true
    isSaving.value = true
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
    isSaving.value = false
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
  position: relative; /* Required for positioning the floating button */
}

.filter-mobile-full-width {
  width: 100% !important;
  max-width: 100% !important;
  min-width: 0 !important;
  margin-bottom: 8px;
}

.mobile-save-fab {
  position: fixed;
  bottom: 16px;
  right: 16px;
  z-index: 1000;
}
</style> 