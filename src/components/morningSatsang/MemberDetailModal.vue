<template>
  <v-dialog
    :model-value="visible"
    @update:model-value="$emit('close')"
    :max-width="smAndDown ? undefined : '800px'"
    :class="{ 'mobile-bottom-sheet': smAndDown }"
    scrollable
  >
    <v-card v-if="member">
      <div v-if="smAndDown" class="bottom-sheet-handle"></div>
      <v-card-title class="d-flex align-center pa-4">
        <v-icon icon="mdi-account-details" class="mr-2" color="primary" />
        <span>Monthly Attendance Details</span>
        <v-spacer />
        <v-btn
          icon="mdi-close" aria-label="Close dialog"
          variant="text"
          size="small"
          @click="$emit('close')"
        />
      </v-card-title>

      <v-divider />

      <v-card-text class="pa-4">
        <!-- Member Header -->
        <div class="d-flex align-center mb-4">
          <v-avatar size="48" color="primary" class="mr-3">
            <span class="text-h6">{{ getInitials(member.full_name) }}</span>
          </v-avatar>
          <div>
            <div class="text-h6">{{ member.full_name }}</div>
            <div class="text-caption text-grey">
              Monthly Attendance Report
            </div>
          </div>
        </div>

        <!-- Summary Stats -->
        <v-row class="mb-4">
          <v-col cols="6" sm="3">
            <v-card variant="outlined" class="text-center pa-2">
              <div class="text-h5 font-weight-bold">{{ member.total_duty }}</div>
              <div class="text-caption">Total Assigned</div>
            </v-card>
          </v-col>
          <v-col cols="6" sm="3">
            <v-card variant="outlined" class="text-center pa-2">
              <div class="text-h5 font-weight-bold text-success">{{ member.present_count }}</div>
              <div class="text-caption">Present</div>
            </v-card>
          </v-col>
          <v-col cols="6" sm="3">
            <v-card variant="outlined" class="text-center pa-2">
              <div class="text-h5 font-weight-bold text-error">{{ member.absent_count }}</div>
              <div class="text-caption">Absent</div>
            </v-card>
          </v-col>
          <v-col cols="6" sm="3">
            <v-card variant="outlined" class="text-center pa-2">
              <v-chip
                :color="getPercentageColor(member.attendance_percentage)"
                size="small"
              >
                <span class="text-h6 font-weight-bold">{{ member.attendance_percentage.toFixed(1) }}%</span>
              </v-chip>
              <div class="text-caption mt-1">Attendance</div>
            </v-card>
          </v-col>
        </v-row>

        <v-divider class="mb-4" />

        <!-- Daily Breakdown -->
        <div class="text-subtitle-1 font-weight-medium mb-2">
          Daily Breakdown
        </div>
        <div class="text-caption text-grey mb-3">
          {{ formatMonthYear(month) }}
        </div>

        <v-card variant="outlined">
          <v-data-table
            :headers="detailHeaders"
            :items="dailyDetails"
            :loading="loading"
            density="compact"
            :items-per-page="10"
            class="elevation-0"
           no-data-text="Nothing here yet — change filters or add data">
            <template #item.duty_date="{ item }">
              <div>
                <div class="font-weight-medium">{{ formatDate(item.duty_date) }}</div>
                <div class="text-caption text-grey">{{ item.day_of_week }}</div>
              </div>
            </template>

            <template #item.status="{ item }">
              <v-chip
                :color="getStatusColor(item.status)"
                size="x-small"
              >
                {{ item.status }}
              </v-chip>
            </template>

            <template #item.event_name="{ item }">
              <span class="text-caption">{{ item.event_name || '-' }}</span>
            </template>

            <template #item.remarks="{ item }">
              <span class="text-caption text-grey">{{ item.remarks || '-' }}</span>
            </template>

            <template #no-data>
              <div class="text-center pa-4">
                <v-icon icon="mdi-calendar-blank" size="32" color="grey" class="mb-2" />
                <div class="text-body-2 text-grey">No duty records found</div>
              </div>
            </template>
          </v-data-table>
        </v-card>
      </v-card-text>

      <v-divider />

      <v-card-actions class="pa-3">
        <v-spacer />
        <v-btn
          variant="text"
          @click="$emit('close')"
        >
          Close
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useDisplay } from 'vuetify'
import { useMorningSatsangStore, type MorningMonthlyRow, type MemberDailyDetail } from '@/stores/morningSatsang'

interface Props {
  member: MorningMonthlyRow | null
  month: string
  visible: boolean
  loading?: boolean
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const { smAndDown } = useDisplay()
const store = useMorningSatsangStore()

const dailyDetails = computed(() => store.memberDailyDetail)

const detailHeaders = [
  { title: 'Date', key: 'duty_date', sortable: false },
  { title: 'Status', key: 'status', sortable: false, align: 'center' as const },
  { title: 'Event', key: 'event_name', sortable: false },
  { title: 'Remarks', key: 'remarks', sortable: false }
]

const getPercentageColor = (percentage: number): string => {
  if (percentage >= 80) return 'success'
  if (percentage >= 60) return 'warning'
  return 'error'
}

const getStatusColor = (status: string): string => {
  if (status === 'Present' || status === 'Present on Vardi') return 'success'
  if (status === 'Absent') return 'error'
  return 'grey'
}

const getInitials = (name: string): string => {
  return name
    .split(' ')
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

const formatDate = (dateStr: string): string => {
  try {
    return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short'
    })
  } catch {
    return dateStr
  }
}

const formatMonthYear = (monthStr: string): string => {
  try {
    return new Date(monthStr + 'T12:00:00').toLocaleDateString('en-IN', {
      month: 'long',
      year: 'numeric'
    })
  } catch {
    return monthStr
  }
}
</script>

<style scoped>
.v-dialog {
  max-height: 90dvh;
}
</style>