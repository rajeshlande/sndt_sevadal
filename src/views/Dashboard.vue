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
      :stats="stats"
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
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useDashboardStore } from '@/stores/dashboard'
import DashboardStats from '@/components/dashboard/DashboardStats.vue'
import RecentEvents from '@/components/dashboard/RecentEvents.vue'
import AttendanceSummary from '@/components/dashboard/AttendanceSummary.vue'

const store = useDashboardStore()

const { stats, events, summary, loading, error } = store

const refreshData = async () => {
  try {
    console.log('Refreshing dashboard data...')
    await Promise.all([
      store.fetchDashboardStats(),
      store.fetchRecentEvents(),
      store.fetchAttendanceSummary()
    ])
    console.log('Dashboard data refreshed successfully')
  } catch (err) {
    console.error('Error refreshing dashboard data:', err)
  }
}

onMounted(() => {
  console.log('Dashboard mounted, fetching initial data...')
  refreshData()
})
</script>

<style lang="scss" scoped>
.dashboard {
  padding: 1rem;
}
</style>