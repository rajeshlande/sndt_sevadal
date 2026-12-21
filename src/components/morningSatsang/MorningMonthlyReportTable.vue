<template>
  <div class="morning-monthly-report">
    <!-- Filters -->
    <v-card variant="outlined" class="mb-4">
      <v-card-text>
        <v-row density="compact">
          <v-col cols="12" sm="6" md="4">
            <v-text-field
              v-model="searchQuery"
              label="Search members"
              prepend-inner-icon="mdi-magnify"
              variant="outlined"
              density="compact"
              hide-details
              clearable
            />
          </v-col>
          <v-col cols="6" sm="3" md="2">
            <v-select
              v-model="genderFilter"
              :items="genderOptions"
              label="Gender"
              variant="outlined"
              density="compact"
              hide-details
              clearable
            />
          </v-col>
          <v-col cols="6" sm="3" md="2">
            <v-select
              v-model="sortBy"
              :items="sortOptions"
              label="Sort by"
              variant="outlined"
              density="compact"
              hide-details
            />
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>

    <!-- Error state -->
    <v-alert
      v-if="loadError"
      type="error"
      variant="tonal"
      class="mb-4"
      closable
      @click:close="loadError = null"
    >
      <div class="d-flex align-center justify-space-between flex-wrap gap-2">
        <span>{{ loadError }}</span>
        <v-btn size="small" variant="tonal" color="error" prepend-icon="mdi-refresh" @click="loadData">
          Retry
        </v-btn>
      </div>
    </v-alert>

    <!-- Summary Stats skeletons -->
    <v-row v-if="isLoading && !summaryStats" class="mb-4">
      <v-col v-for="n in 4" :key="n" cols="6" sm="3">
        <v-skeleton-loader type="card" height="72" />
      </v-col>
    </v-row>

    <!-- Summary Stats -->
    <v-row v-else-if="summaryStats" class="mb-4">
      <v-col cols="6" sm="3">
        <v-card color="primary" variant="tonal">
          <v-card-text class="text-center pa-3">
            <div class="text-h5 font-weight-bold">{{ summaryStats.total_members }}</div>
            <div class="text-caption">Members with Duty</div>
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="6" sm="3">
        <v-card color="success" variant="tonal">
          <v-card-text class="text-center pa-3">
            <div class="text-h5 font-weight-bold">{{ summaryStats.avg_attendance.toFixed(1) }}%</div>
            <div class="text-caption">Avg Attendance</div>
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="6" sm="3">
        <v-card color="info" variant="tonal">
          <v-card-text class="text-center pa-3">
            <div class="text-h5 font-weight-bold">{{ summaryStats.total_duties }}</div>
            <div class="text-caption">Total Duties</div>
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="6" sm="3">
        <v-card color="warning" variant="tonal">
          <v-card-text class="text-center pa-3">
            <div class="text-h5 font-weight-bold">{{ summaryStats.perfect_attendance_count }}</div>
            <div class="text-caption">100% Attendance</div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Data Table -->
    <v-card variant="outlined">
      <v-data-table
        :headers="tableHeaders"
        :items="filteredReport"
        :search="searchQuery"
        :loading="isLoading"
        :sort-by="[{ key: sortBy, order: 'desc' }]"
        hover
        class="elevation-0"
       :items-per-page="25" no-data-text="Nothing here yet — change filters or add data">
        <template #item.full_name="{ item }">
          <div class="d-flex align-center">
            <v-avatar
              size="32"
              :color="item.gender?.toLowerCase() === 'female' ? 'pink-lighten-3' : 'primary'"
              class="mr-2"
            >
              <span class="text-caption">{{ getInitials(item.full_name) }}</span>
            </v-avatar>
            <div>
              <div>{{ item.full_name }}</div>
              <div class="text-caption text-medium-emphasis">{{ item.gender || '—' }}</div>
            </div>
          </div>
        </template>

        <template #item.total_duty="{ item }">
          <v-chip size="small" variant="outlined">{{ item.total_duty }} days</v-chip>
        </template>

        <template #item.present_count="{ item }">
          <v-chip size="small" color="success" variant="tonal">{{ item.present_count }}</v-chip>
        </template>

        <template #item.absent_count="{ item }">
          <v-chip size="small" color="error" variant="tonal">{{ item.absent_count }}</v-chip>
        </template>

        <template #item.attendance_percentage="{ item }">
          <v-chip :color="getPercentageColor(item.attendance_percentage)" size="small">
            {{ item.attendance_percentage.toFixed(1) }}%
          </v-chip>
        </template>

        <template #item.actions="{ item }">
          <v-btn
            icon="mdi-eye" aria-label="View details"
            size="small"
            variant="text"
            color="primary"
            @click="$emit('view-detail', item)"
          />
        </template>

        <template #no-data>
          <div class="text-center pa-8">
            <v-icon icon="mdi-calendar-blank-outline" size="56" color="grey-lighten-1" class="mb-3" />
            <div class="text-body-1 text-medium-emphasis mb-1">No duty records for this month</div>
            <div class="text-caption text-grey">Assign duties in the "Assign duty" tab to see reports here</div>
          </div>
        </template>
      </v-data-table>
    </v-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useMorningSatsangStore, type MorningMonthlyRow, type MonthlySummaryStats } from '@/stores/morningSatsang'

interface Props {
  month: string
  loading?: boolean
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (e: 'view-detail', member: MorningMonthlyRow): void
}>()

const store = useMorningSatsangStore()

const searchQuery = ref('')
const sortBy = ref('attendance_percentage')
const genderFilter = ref<string | null>(null)
const summaryStats = ref<MonthlySummaryStats | null>(null)
const isLoading = ref(false)
const loadError = ref<string | null>(null)

const genderOptions = [
  { title: 'Male', value: 'male' },
  { title: 'Female', value: 'female' }
]

const sortOptions = [
  { title: 'Attendance % (High to Low)', value: 'attendance_percentage' },
  { title: 'Total Duties (High to Low)', value: 'total_duty' },
  { title: 'Name (A-Z)', value: 'full_name' }
]

const tableHeaders = [
  { title: 'Member Name', key: 'full_name', sortable: true },
  { title: 'Total Assigned', key: 'total_duty', sortable: true, align: 'center' as const },
  { title: 'Present', key: 'present_count', sortable: true, align: 'center' as const },
  { title: 'Absent', key: 'absent_count', sortable: true, align: 'center' as const },
  { title: 'Percentage', key: 'attendance_percentage', sortable: true, align: 'center' as const },
  { title: 'Details', key: 'actions', sortable: false, align: 'center' as const }
]

const filteredReport = computed(() => {
  if (!genderFilter.value) return store.monthlyReport
  const g = genderFilter.value.toLowerCase()
  return store.monthlyReport.filter((r) => r.gender?.toLowerCase() === g)
})

const getPercentageColor = (percentage: number): string => {
  if (percentage >= 80) return 'success'
  if (percentage >= 60) return 'warning'
  return 'error'
}

const getInitials = (name: string): string =>
  name.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2)

const loadData = async () => {
  isLoading.value = true
  loadError.value = null
  try {
    await Promise.all([
      store.fetchMonthlyReport(props.month),
      store.fetchMonthlySummaryStats(props.month)
    ])
    summaryStats.value = store.summaryStats
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Failed to load report. Please retry.'
  } finally {
    isLoading.value = false
  }
}

watch(() => props.month, () => {
  loadData()
})

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.morning-monthly-report {
  width: 100%;
}
</style>
