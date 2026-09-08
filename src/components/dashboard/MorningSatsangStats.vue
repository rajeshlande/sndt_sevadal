<template>
  <v-card class="sneat-card">
    <v-card-title class="d-flex align-center">
      <v-icon icon="mdi-weather-sunset-up" class="me-2" color="orange" />
      Morning Satsang
      <v-spacer />
      <v-btn variant="text" color="primary" size="small" to="/morning-satsang-attendance">
        View All
      </v-btn>
    </v-card-title>

    <v-card-text>
      <!-- Loading -->
      <div v-if="loading" class="d-flex justify-center py-4">
        <v-progress-circular indeterminate color="primary" size="32" />
      </div>

      <!-- Stats cards -->
      <v-row v-else density="compact" class="mb-4">
        <v-col cols="6" sm="3">
          <v-card variant="tonal" color="primary" class="text-center pa-2">
            <div class="text-h5 font-weight-bold">{{ stats.totalDuties }}</div>
            <div class="text-caption">Total Duties</div>
          </v-card>
        </v-col>
        <v-col cols="6" sm="3">
          <v-card variant="tonal" color="success" class="text-center pa-2">
            <div class="text-h5 font-weight-bold">{{ stats.presentCount }}</div>
            <div class="text-caption">Present</div>
          </v-card>
        </v-col>
        <v-col cols="6" sm="3">
          <v-card variant="tonal" color="error" class="text-center pa-2">
            <div class="text-h5 font-weight-bold">{{ stats.absentCount }}</div>
            <div class="text-caption">Absent</div>
          </v-card>
        </v-col>
        <v-col cols="6" sm="3">
          <v-card variant="tonal" color="warning" class="text-center pa-2">
            <div class="text-h5 font-weight-bold">{{ stats.avgAttendance }}%</div>
            <div class="text-caption">Avg Attendance</div>
          </v-card>
        </v-col>
      </v-row>

      <!-- Recent duty dates -->
      <div v-if="!loading && recentDates.length > 0">
        <div class="text-subtitle-2 text-medium-emphasis mb-2">Recent Duty Dates</div>
        <v-list density="compact" class="pa-0">
          <v-list-item
            v-for="item in recentDates"
            :key="item.duty_date"
            class="px-0"
          >
            <template #prepend>
              <v-icon icon="mdi-calendar-check" size="small" color="orange" class="me-2" />
            </template>
            <v-list-item-title class="text-body-2">
              {{ formatDate(item.duty_date) }}
            </v-list-item-title>
            <template #append>
              <div class="d-flex align-center gap-2">
                <v-chip size="x-small" color="success" variant="tonal">
                  {{ item.present }} present
                </v-chip>
                <v-chip size="x-small" color="error" variant="tonal">
                  {{ item.absent }} absent
                </v-chip>
              </div>
            </template>
          </v-list-item>
        </v-list>
      </div>

      <div v-else-if="!loading" class="text-center text-medium-emphasis py-2 text-caption">
        No morning satsang data for this month
      </div>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { supabase } from '@/lib/supabase'

interface DutyDateSummary {
  duty_date: string
  present: number
  absent: number
}

interface MorningSatsangStatsData {
  totalDuties: number
  presentCount: number
  absentCount: number
  avgAttendance: string
}

const loading = ref(false)
const stats = ref<MorningSatsangStatsData>({
  totalDuties: 0,
  presentCount: 0,
  absentCount: 0,
  avgAttendance: '0.0'
})
const recentDates = ref<DutyDateSummary[]>([])

const formatDate = (dateStr: string): string => {
  try {
    return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-IN', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  } catch {
    return dateStr
  }
}

const fetchStats = async () => {
  loading.value = true
  try {
    const now = new Date()
    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`

    // Get current month summary stats
    const { data: summaryData } = await supabase.rpc('get_monthly_morning_summary_stats', {
      p_month: monthStart
    })

    if (summaryData && Array.isArray(summaryData) && summaryData.length > 0) {
      const s = summaryData[0] as {
        total_duties: number
        avg_attendance: number
        total_members: number
        perfect_attendance_count: number
      }
      const total = Number(s.total_duties) || 0
      const avg = Number(s.avg_attendance) || 0
      const present = Math.round((avg / 100) * total)
      stats.value = {
        totalDuties: total,
        presentCount: present,
        absentCount: total - present,
        avgAttendance: avg.toFixed(1)
      }
    }

    // Get recent duty dates with attendance counts (last 5 distinct dates)
    const { data: dutyData } = await supabase
      .from('morning_satsang_duty')
      .select('duty_date')
      .gte('duty_date', monthStart)
      .order('duty_date', { ascending: false })
      .limit(100)

    if (dutyData) {
      // Get distinct dates
      const distinctDates = [...new Set((dutyData as { duty_date: string }[]).map(d => d.duty_date))].slice(0, 5)

      // For each date, count present/absent from attendance table
      const dateStats: DutyDateSummary[] = await Promise.all(
        distinctDates.map(async (date: string) => {
          const { data: attData } = await supabase
            .from('morning_satsang_attendance')
            .select('attendance_status')
            .eq('attendance_date', date)

          const rows = (attData || []) as { attendance_status: string }[]
          const present = rows.filter(
            a => a.attendance_status === 'Present' || a.attendance_status === 'Present on Vardi'
          ).length
          const absent = rows.filter(a => a.attendance_status === 'Absent').length

          return { duty_date: date, present, absent }
        })
      )

      recentDates.value = dateStats
    }
  } catch (e) {
    console.error('Error fetching morning satsang stats:', e)
  } finally {
    loading.value = false
  }
}

onMounted(fetchStats)
</script>

<style scoped>
.sneat-card {
  height: 100%;
}
.gap-2 {
  gap: 8px;
}
</style>
