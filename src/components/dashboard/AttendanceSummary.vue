<template>
  <v-card class="sneat-card">
    <v-card-title class="d-flex align-center">
      <v-icon icon="mdi-chart-box" class="me-2" />
      Attendance Summary
      <v-spacer />
      <v-btn
        variant="text"
        color="primary"
        prepend-icon="mdi-refresh"
        :loading="loading"
        @click="$emit('refresh')"
      >
        Refresh
      </v-btn>
    </v-card-title>

    <v-card-text>
      <v-row>
        <!-- Today's Stats -->
        <v-col cols="12" md="4">
          <v-card
            variant="outlined"
            class="h-100"
          >
            <v-card-text>
              <div class="text-h6 mb-4">Today's Attendance</div>
              <div class="d-flex align-center mb-2">
                <v-icon
                  icon="mdi-check-circle"
                  color="success"
                  class="me-2"
                />
                <span class="text-body-1">Present</span>
                <v-spacer />
                <span class="text-h6">{{ summary?.presentToday || 0 }}</span>
              </div>
              <div class="d-flex align-center mb-2">
                <v-icon
                  icon="mdi-close-circle"
                  color="error"
                  class="me-2"
                />
                <span class="text-body-1">Absent</span>
                <v-spacer />
                <span class="text-h6">{{ summary?.absentToday || 0 }}</span>
              </div>
              <div class="d-flex align-center">
                <v-icon
                  icon="mdi-account-group"
                  color="primary"
                  class="me-2"
                />
                <span class="text-body-1">Total</span>
                <v-spacer />
                <span class="text-h6">{{ summary?.totalToday || 0 }}</span>
              </div>
            </v-card-text>
          </v-card>
        </v-col>

        <!-- Monthly Trend -->
        <v-col cols="12" md="8">
          <v-card
            variant="outlined"
            class="h-100"
          >
            <v-card-text>
              <div class="text-h6 mb-4">Monthly Trend</div>
              <div class="d-flex align-center mb-2">
                <v-icon
                  icon="mdi-trending-up"
                  :color="(summary?.monthlyGrowth ?? 0) > 0 ? 'success' : 'error'"
                  class="me-2"
                />
                <span class="text-body-1">Monthly Growth</span>
                <v-spacer />
                <span
                  class="text-h6"
                  :class="(summary?.monthlyGrowth ?? 0) > 0 ? 'text-success' : 'text-error'"
                >
                  {{ (summary?.monthlyGrowth ?? 0) > 0 ? '+' : '' }}{{ summary?.monthlyGrowth ? summary.monthlyGrowth.toFixed(2) : '0.00' }}%
                </span>
              </div>
              <div class="d-flex align-center mb-2">
                <v-icon
                  icon="mdi-calendar-month"
                  color="info"
                  class="me-2"
                />
                <span class="text-body-1">Average Monthly Attendance</span>
                <v-spacer />
                <span class="text-h6">{{ summary?.averageMonthlyAttendance || 0 }}</span>
              </div>
              <div class="d-flex align-center">
                <v-icon
                  icon="mdi-chart-line"
                  color="primary"
                  class="me-2"
                />
                <span class="text-body-1">Monthly Attendance Rate</span>
                <v-spacer />
                <span class="text-h6">{{ summary?.monthlyAttendanceRate ? summary.monthlyAttendanceRate.toFixed(2) : '0.00' }}%</span>
              </div>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
interface AttendanceSummary {
  presentToday: number
  absentToday: number
  totalToday: number
  monthlyGrowth: number
  averageMonthlyAttendance: number
  monthlyAttendanceRate: number
}

defineProps<{
  summary: AttendanceSummary | null
  loading?: boolean
}>()

defineEmits<{
  (e: 'refresh'): void
}>()
</script>

<style lang="scss" scoped>
.sneat-card {
  height: 100%;
}
</style> 