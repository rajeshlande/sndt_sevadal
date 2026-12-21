<template>
  <v-row>
    <!-- Total Members Card -->
    <v-col cols="12" sm="6" md="4">
      <v-card class="stat-card" :loading="loading">
        <v-card-text>
          <div class="d-flex justify-space-between align-center mb-2">
            <div class="text-subtitle-1 text-medium-emphasis">Active Members</div>
            <v-icon color="primary" icon="mdi-account-group" />
          </div>
          <div class="d-flex align-center">
            <div class="text-h4 font-weight-bold">{{ stats?.activeMembers || 0 }}</div>
            <div class="ml-2">
              <v-chip
                size="small"
                :color="(stats?.growthPercentage ?? 0) >= 0 ? 'success' : 'error'"
                class="font-weight-medium"
              >
                {{ (stats?.growthPercentage ?? 0) >= 0 ? '+' : '' }}{{ stats?.growthPercentage ? stats.growthPercentage.toFixed(2) : '0.00' }}%
              </v-chip>
            </div>
          </div>
          <div class="text-caption text-medium-emphasis mt-2">
            {{ stats?.totalMembers || 0 }} Total Members
          </div>
          <div class="d-flex align-center mt-2">
            <div class="d-flex align-center me-4">
              <v-icon role="img" :aria-label="'Male'" icon="mdi-gender-male" color="primary" size="small" class="me-1" />
              <span class="text-body-2">{{ stats?.activeMaleMembers || 0 }}</span>
            </div>
            <div class="d-flex align-center">
              <v-icon role="img" :aria-label="'Female'" icon="mdi-gender-female" color="error" size="small" class="me-1" />
              <span class="text-body-2">{{ stats?.activeFemaleMembers || 0 }}</span>
            </div>
          </div>
        </v-card-text>
      </v-card>
    </v-col>

    <!-- Total Events Card -->
    <v-col cols="12" sm="6" md="4">
      <v-card class="stat-card" :loading="loading">
        <v-card-text>
          <div class="d-flex justify-space-between align-center mb-2">
            <div class="text-subtitle-1 text-medium-emphasis">Total Events</div>
            <v-icon color="primary" icon="mdi-calendar-check" />
          </div>
          <div class="text-h4 font-weight-bold">{{ stats?.totalEvents || 0 }}</div>
          <div class="text-caption text-medium-emphasis mt-2">
            {{ stats?.eventsThisMonth || 0 }} This Month • {{ stats?.upcomingEvents || 0 }} Upcoming
          </div>
        </v-card-text>
      </v-card>
    </v-col>

    <!-- Recent Event Attendance Card -->
    <v-col cols="12" sm="6" md="4">
      <v-card class="stat-card" :loading="loading">
        <v-card-text>
          <div class="d-flex justify-space-between align-center mb-2">
            <div class="text-subtitle-1 text-medium-emphasis">Recent Event Attendance</div>
            <v-icon color="primary" icon="mdi-clipboard-check" />
          </div>
          <div class="d-flex align-center">
            <div class="text-h4 font-weight-bold">{{ stats?.recentEventAttendance || 0 }}</div>
            <div class="ml-2">
              <v-chip
                size="small"
                :color="getAttendanceRateColor(stats?.attendanceRate)"
                class="font-weight-medium"
              >
                {{ stats?.attendanceRate ? stats.attendanceRate.toFixed(2) : '0.00' }}%
              </v-chip>
            </div>
          </div>
          <template v-if="stats?.recentEventName">
            <div class="text-subtitle-2 font-weight-medium mt-3 mb-1">
              {{ stats.recentEventName }}
            </div>
          </template>
          <div class="d-flex align-center mt-2">
            <div class="d-flex align-center me-4">
              <v-icon role="img" :aria-label="'Male'" icon="mdi-gender-male" color="primary" size="small" class="me-1" />
              <span class="text-body-2">{{ stats?.recentEventMaleAttendance || 0 }}</span>
            </div>
            <div class="d-flex align-center">
              <v-icon role="img" :aria-label="'Female'" icon="mdi-gender-female" color="error" size="small" class="me-1" />
              <span class="text-body-2">{{ stats?.recentEventFemaleAttendance || 0 }}</span>
            </div>
          </div>
          <template v-if="stats?.recentEventDate">
            <div class="text-caption text-medium-emphasis mt-2">
              {{ formatEventDate(stats.recentEventDate) }}
            </div>
          </template>
        </v-card-text>
      </v-card>
    </v-col>
  </v-row>
</template>

<script setup lang="ts">
import { formatEventDate } from '@/utils/dateUtils'

interface DashboardStats {
  totalMembers: number
  activeMembers: number
  growthPercentage: number
  totalEvents: number
  eventsThisMonth: number
  upcomingEvents: number
  totalAttendance: number
  recentEventAttendance: number
  attendanceRate: number
  recentEventDate?: string
  recentEventName?: string
  recentEventMaleAttendance?: number
  recentEventFemaleAttendance?: number
  activeMaleMembers?: number
  activeFemaleMembers?: number
}

defineProps<{
  stats: DashboardStats | null
  loading?: boolean
  error?: string | null
}>()

defineEmits<{
  (e: 'retry'): void
}>()

const getAttendanceRateColor = (rate?: number) => {
  if (!rate) return 'warning'
  if (rate >= 75) return 'success'
  if (rate >= 50) return 'warning'
  return 'error'
}
</script>

<style lang="scss" scoped>
.sneat-card {
  height: 100%;
  transition: transform 0.2s ease;

  @media (hover: hover) and (pointer: fine) {
    &:hover {
      transform: translateY(-4px);
    }
  }

  &:active {
    transform: scale(0.98);
  }
}
</style> 