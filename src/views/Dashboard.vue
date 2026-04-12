<template>
  <div class="dashboard">
    <div class="d-flex justify-space-between align-center mb-6">
      <h1 class="text-h4 font-weight-bold">Dashboard</h1>
            <v-btn
              color="primary"
        prepend-icon="mdi-refresh"
        :loading="loading"
        @click="refreshData"
      >
        Refresh
            </v-btn>
    </div>

    <v-alert
      v-if="error"
      type="error"
      class="mb-4"
      closable
    >
      {{ error }}
    </v-alert>

    <DashboardStats
      :stats="stats ? {
        ...stats,
        attendanceRate: stats.recentEventAttendance / (stats.totalMembers || 1) * 100,
        recentEventDate: stats.recentEventDate || undefined
      } : null"
      :loading="loading"
      :error="error"
      @retry="refreshData"
    />

    <v-row class="mt-6">
      <v-col cols="12" md="8">
        <RecentEvents
          :events="events"
          :loading="loading"
          :error="error"
          @retry="refreshData"
        />
      </v-col>
      <v-col cols="12" md="4">
        <AttendanceSummary
          :summary="summary"
          :loading="loading"
          :error="error"
          @retry="refreshData"
        />
      </v-col>
    </v-row>

    <!-- Morning Satsang Section -->
    <v-row class="mt-6">
      <v-col cols="12" md="6">
        <MorningSatsangStats />
      </v-col>
    </v-row>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useDashboardStore } from '@/stores/dashboard'
import DashboardStats from '@/components/dashboard/DashboardStats.vue'
import RecentEvents from '@/components/dashboard/RecentEvents.vue'
import AttendanceSummary from '@/components/dashboard/AttendanceSummary.vue'
import MorningSatsangStats from '@/components/dashboard/MorningSatsangStats.vue'
import { storeToRefs } from 'pinia'

const store = useDashboardStore()
const loading = ref(false)
const error = ref<string | null>(null)

// Watch for store state changes
watch(() => store.stats, (newStats) => {
  console.log('Dashboard stats updated:', newStats)
}, { deep: true })

watch(() => store.events, (newEvents) => {
  console.log('Recent events updated:', newEvents)
}, { deep: true })

watch(() => store.summary, (newSummary) => {
  console.log('Attendance summary updated:', newSummary)
}, { deep: true })

const refreshData = async () => {
  try {
    loading.value = true
    error.value = null
    console.log('Refreshing dashboard data...')
    const result = await store.refreshAll()
    console.log('Dashboard data refreshed successfully:', result)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'An error occurred'
    console.error('Error refreshing dashboard:', err)
  } finally {
    loading.value = false
  }
}

// Store for the interval ID
const refreshInterval = ref<number | null>(null)

// Set up auto-refresh interval
const setupAutoRefresh = () => {
  console.log('Setting up auto-refresh interval...')
  refreshInterval.value = window.setInterval(refreshData, 5 * 60 * 1000)
}

// Single onMounted hook to handle both initial data fetch and auto-refresh setup
onMounted(async () => {
  console.log('Dashboard mounted, fetching initial data...')
  
  // Reset store state and fetch initial data
  store.resetStore()
  await refreshData()
  
  // Set up auto-refresh
  setupAutoRefresh()
})

// Clean up interval on unmount
onUnmounted(() => {
  console.log('Cleaning up auto-refresh interval...')
  if (refreshInterval.value) {
    clearInterval(refreshInterval.value)
  }
})

// Expose store state to template
const { stats, events, summary } = storeToRefs(store)

interface DashboardStats {
  totalMembers: number;
  activeMembers: number;
  growthPercentage: number;
  totalEvents: number;
  eventsThisMonth: number;
  upcomingEvents: number;
  totalAttendance: number;
  recentEventAttendance: number;
  attendanceRate: number;
  recentEventDate?: string;
  recentEventMaleAttendance: number;
  recentEventFemaleAttendance: number;
  recentEventName?: string;
}

interface Event {
  id: number;
  event_id: string;
  event_name: string;
  event_date: string;
  location: string;
  total_attendance: number;
  male_attendance: number;
  female_attendance: number;
  male_percentage: number;
  female_percentage: number;
}
</script>

<style lang="scss" scoped>
.dashboard {
  padding: 1rem;
}
</style>