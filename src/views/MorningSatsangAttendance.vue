<template>
  <div class="morning-satsang pb-20">
    <v-row>
      <v-col cols="12">
        <h1 class="text-h5 text-md-h4 mb-2">Morning Satsang Attendance</h1>
        <p class="text-body-2 text-medium-emphasis mb-4">
          Mon–Sat duty (Vardi) assignment and attendance (7–8 AM). Rules are enforced on the server.
        </p>
      </v-col>
    </v-row>

    <v-tabs v-model="tab" grow class="mb-4" color="primary" show-arrows>
      <v-tab v-if="canAssign" value="assign" prepend-icon="mdi-account-multiple-plus">Assign duty</v-tab>
      <v-tab v-if="canMark" value="mark" prepend-icon="mdi-gesture-tap">Mark attendance</v-tab>
      <v-tab value="report" prepend-icon="mdi-chart-box-outline">Monthly report</v-tab>
    </v-tabs>

    <v-window v-model="tab">
      <!-- Assign -->
      <v-window-item v-if="canAssign" value="assign">
        <v-card variant="outlined" class="mb-4">
          <v-card-text>
            <v-row density="compact">
              <v-col cols="12" sm="6">
                <v-text-field
                  v-model="dutyDateAssign"
                  label="Duty date"
                  type="date"
                  variant="outlined"
                  density="comfortable"
                  hide-details="auto"
                />
              </v-col>
              <v-col cols="12" sm="6">
                <v-select
                  v-model="selectedEventIdAssign"
                  :items="eventsForSelectedDate"
                  item-title="label"
                  item-value="event_id"
                  label="Event (same calendar date)"
                  variant="outlined"
                  density="comfortable"
                  clearable
                  hide-details="auto"
                  :loading="eventsStore.loading"
                />
              </v-col>
            </v-row>
            <v-alert
              v-if="eventsForSelectedDate.length === 0 && dutyDateAssign"
              type="warning"
              variant="tonal"
              density="compact"
              class="mt-2"
            >
              No event exists for this date. Create one under Events first.
            </v-alert>

            <v-row density="compact" class="mt-2">
              <v-col cols="12" sm="4">
                <v-text-field
                  v-model="searchAssign"
                  label="Search members"
                  prepend-inner-icon="mdi-magnify"
                  variant="outlined"
                  density="comfortable"
                  hide-details
                  clearable
                />
              </v-col>
              <v-col cols="6" sm="4">
                <v-select
                  v-model="genderAssign"
                  :items="genderOptions"
                  label="Gender"
                  variant="outlined"
                  density="comfortable"
                  hide-details
                  clearable
                />
              </v-col>
              <v-col cols="6" sm="4">
                <v-select
                  v-model="groupAssign"
                  :items="groupOptions"
                  label="Seva group"
                  variant="outlined"
                  density="comfortable"
                  hide-details
                  clearable
                />
              </v-col>
            </v-row>

            <div class="d-flex flex-wrap gap-2 mt-4">
              <v-text-field
                v-model.number="autoLimit"
                label="Auto-assign count"
                type="number"
                min="1"
                max="50"
                style="max-width: 160px"
                variant="outlined"
                density="comfortable"
                hide-details
              />
              <v-btn
                color="secondary"
                variant="tonal"
                :loading="store.loading"
                :disabled="!canRunAssign"
                @click="runAutoAssign"
              >
                Auto rotation
              </v-btn>
              <v-btn
                color="primary"
                :loading="store.loading"
                :disabled="!canRunAssign || selectedIds.size === 0"
                @click="runAssignSelected"
              >
                Assign selected ({{ selectedIds.size }})
              </v-btn>
            </div>
          </v-card-text>
        </v-card>

        <v-card variant="outlined">
          <v-card-title class="text-subtitle-1">Members</v-card-title>
          <v-list lines="three" class="pa-0">
            <template v-for="m in filteredAssignable" :key="m.member_id">
              <v-list-item>
                <template #prepend>
                  <v-checkbox
                    :model-value="selectedIds.has(m.member_id)"
                    hide-details
                    density="compact"
                    @update:model-value="(v: boolean | null) => toggleSelect(m.member_id, !!v)"
                  />
                </template>
                <v-list-item-title>{{ m.full_name }}</v-list-item-title>
                <v-list-item-subtitle>
                  {{ m.gender || '—' }}
                  <span v-if="m.group_local"> · {{ m.group_local }}</span>
                </v-list-item-subtitle>
                <v-list-item-subtitle class="text-caption">
                  Last duty:
                  {{ m.last_duty_date ? formatDisplayDate(m.last_duty_date) : 'Never' }}
                </v-list-item-subtitle>
                <template #append>
                  <v-chip
                    v-if="preAssignedIds.has(m.member_id)"
                    size="x-small"
                    color="success"
                    variant="tonal"
                    class="ml-1"
                  >
                    Assigned
                  </v-chip>
                </template>
              </v-list-item>
              <v-divider />
            </template>
          </v-list>
          <v-alert v-if="!store.loading && filteredAssignable.length === 0" type="info" variant="tonal" class="ma-2">
            No members match filters.
          </v-alert>
        </v-card>
      </v-window-item>

      <!-- Mark -->
      <v-window-item v-if="canMark" value="mark">
        <v-card variant="outlined" class="mb-4">
          <v-card-text>
            <v-row density="compact">
              <v-col cols="12" sm="6">
                <v-text-field
                  v-model="dutyDateMark"
                  label="Duty date"
                  type="date"
                  variant="outlined"
                  density="comfortable"
                  hide-details="auto"
                />
              </v-col>
              <v-col cols="12" sm="6">
                <v-select
                  v-model="selectedEventIdMark"
                  :items="eventsForMarkDate"
                  item-title="label"
                  item-value="event_id"
                  label="Event"
                  variant="outlined"
                  density="comfortable"
                  hide-details="auto"
                  :loading="eventsStore.loading"
                />
              </v-col>
            </v-row>
            <v-btn
              class="mt-2"
              color="primary"
              variant="tonal"
              :disabled="!dutyDateMark || !selectedEventIdMark"
              :loading="store.loading"
              @click="loadRoster"
            >
              Load duty roster
            </v-btn>
          </v-card-text>
        </v-card>

        <v-card
          v-for="row in store.markingRoster"
          :key="row.member_id"
          variant="outlined"
          class="mb-3"
        >
          <v-card-text>
            <div class="text-subtitle-1 font-weight-medium mb-2">{{ row.full_name }}</div>
            <div class="text-caption text-medium-emphasis mb-3">
              {{ row.gender || '—' }}
              <span v-if="row.group_local"> · {{ row.group_local }}</span>
            </div>
            <div class="d-flex flex-wrap align-center gap-2">
              <v-radio-group
                :model-value="markStatus[row.member_id]"
                class="morning-mark-radios w-100"
                density="compact"
                hide-details
                @update:model-value="(v: string | null) => v && setMarkStatus(row.member_id, v as MarkStatus)"
              >
                <v-radio label="Present on Vardi" value="Present on Vardi" color="success" />
                <v-radio label="Present" value="Present" color="primary" />
                <v-radio label="Absent" value="Absent" color="error" />
              </v-radio-group>
            </div>
          </v-card-text>
        </v-card>

        <v-alert
          v-if="!store.loading && tab === 'mark' && rosterLoaded && store.markingRoster.length === 0"
          type="info"
          variant="tonal"
        >
          No duty assigned for this date and event.
        </v-alert>

        <div
          v-if="canMark && store.markingRoster.length > 0"
          class="morning-satsang__sticky-actions"
        >
          <v-btn
            block
            size="large"
            color="primary"
            :loading="store.loading"
            @click="submitMarks"
          >
            Submit attendance
          </v-btn>
        </div>
      </v-window-item>

      <!-- Report -->
      <v-window-item value="report">
        <!-- Month selector -->
        <v-card variant="outlined" class="mb-4">
          <v-card-text>
            <v-row density="compact">
              <v-col cols="6" sm="3">
                <v-select
                  v-model="reportMonth"
                  :items="monthItems"
                  label="Month"
                  variant="outlined"
                  density="compact"
                  hide-details
                />
              </v-col>
              <v-col cols="6" sm="3">
                <v-select
                  v-model="reportYear"
                  :items="yearItems"
                  label="Year"
                  variant="outlined"
                  density="compact"
                  hide-details
                />
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>

        <MorningMonthlyReportTable
          :month="monthFirstDay"
          :loading="store.loading"
          @view-detail="openMemberDetail"
        />

        <MemberDetailModal
          :member="selectedMember"
          :month="monthFirstDay"
          :visible="detailModalVisible"
          :loading="store.memberDetailLoading"
          @close="detailModalVisible = false"
        />

        <v-alert v-if="!store.loading && monthlyLoaded && store.monthlyReport.length === 0" type="info" variant="tonal">
          No duty rows in this month.
        </v-alert>
      </v-window-item>
    </v-window>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useMorningSatsangStore } from '@/stores/morningSatsang'
import { useEventsStore } from '@/stores/events'
import { useAuthStore } from '@/stores/auth'
import { useMessageStore } from '@/stores/message'
import MorningMonthlyReportTable from '@/components/morningSatsang/MorningMonthlyReportTable.vue'
import MemberDetailModal from '@/components/morningSatsang/MemberDetailModal.vue'
import type { MorningMonthlyRow } from '@/stores/morningSatsang'

type MarkStatus = 'Present on Vardi' | 'Present' | 'Absent'

function rosterStatusToMark(status: string | null | undefined): MarkStatus {
  if (status === 'Absent' || status === 'Present' || status === 'Present on Vardi') {
    return status
  }
  return 'Present on Vardi'
}

const store = useMorningSatsangStore()
const eventsStore = useEventsStore()
const auth = useAuthStore()
const message = useMessageStore()

const canAssign = computed(() => auth.isAdmin || auth.isSevadalAdhikari)
const canMark = computed(() => canAssign.value || auth.isModerator)

const tab = ref<'assign' | 'mark' | 'report'>('report')

const isoToday = () => {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const dutyDateAssign = ref(isoToday())
const dutyDateMark = ref(isoToday())
const selectedEventIdAssign = ref<string | null>(null)
const selectedEventIdMark = ref<string | null>(null)

const searchAssign = ref('')
const genderAssign = ref<string | null>(null)
const groupAssign = ref<string | null>(null)
const genderOptions = ['Male', 'Female']
const autoLimit = ref(4)

const selectedIds = ref(new Set<string>())
const preAssignedIds = ref(new Set<string>())

const markStatus = ref<Record<string, MarkStatus>>({})
const rosterLoaded = ref(false)
const monthlyLoaded = ref(false)
const detailModalVisible = ref(false)
const selectedMember = ref<MorningMonthlyRow | null>(null)

const reportMonth = ref(String(new Date().getMonth() + 1).padStart(2, '0'))
const reportYear = ref(new Date().getFullYear())
const monthItems = [
  { title: 'January', value: '01' },
  { title: 'February', value: '02' },
  { title: 'March', value: '03' },
  { title: 'April', value: '04' },
  { title: 'May', value: '05' },
  { title: 'June', value: '06' },
  { title: 'July', value: '07' },
  { title: 'August', value: '08' },
  { title: 'September', value: '09' },
  { title: 'October', value: '10' },
  { title: 'November', value: '11' },
  { title: 'December', value: '12' }
]
const yearItems = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i)

function eventLabel(e: { event_name: string; event_date: string; location?: string | null }) {
  const loc = e.location ? ` · ${e.location}` : ''
  return `${e.event_name} (${e.event_date})${loc}`
}

const eventsForSelectedDate = computed(() => {
  const d = dutyDateAssign.value
  return eventsStore.events
    .filter((e) => e.event_date === d)
    .map((e) => ({ ...e, label: eventLabel(e) }))
})

const eventsForMarkDate = computed(() => {
  const d = dutyDateMark.value
  return eventsStore.events
    .filter((e) => e.event_date === d)
    .map((e) => ({ ...e, label: eventLabel(e) }))
})

const groupOptions = computed(() => {
  const s = new Set<string>()
  for (const m of store.assignableMembers) {
    if (m.group_local && m.group_local.trim()) s.add(m.group_local.trim())
  }
  return Array.from(s).sort()
})

// Filters the visible member list only — never mutates selectedIds or preAssignedIds.
// Pre-selected IDs are retained in full regardless of which members are visible.
const filteredAssignable = computed(() => {
  const q = searchAssign.value.trim().toLowerCase()
  return store.assignableMembers.filter((m) => {
    if (!q) return true
    return (
      m.full_name.toLowerCase().includes(q) ||
      (m.gender && m.gender.toLowerCase().includes(q)) ||
      (m.group_local && m.group_local.toLowerCase().includes(q))
    )
  })
})

const canRunAssign = computed(
  () => !!dutyDateAssign.value && !!selectedEventIdAssign.value
)

function formatDisplayDate(iso: string) {
  try {
    return new Date(iso + 'T12:00:00').toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  } catch {
    return iso
  }
}

function toggleSelect(id: string, on: boolean) {
  const next = new Set(selectedIds.value)
  if (on) next.add(id)
  else next.delete(id)
  selectedIds.value = next
}

function setMarkStatus(memberId: string, status: MarkStatus) {
  markStatus.value = { ...markStatus.value, [memberId]: status }
}

async function runAutoAssign() {
  if (!canRunAssign.value) return
  try {
    const res = await store.assignAuto(
      dutyDateAssign.value,
      selectedEventIdAssign.value!,
      Math.max(1, autoLimit.value || 4)
    )
    message.showMessage(`Assigned ${res?.assigned ?? 0} member(s).`, 'success')
    await store.fetchAssignableMembers(genderAssign.value, groupAssign.value)
  } catch (e: unknown) {
    message.showMessage(e instanceof Error ? e.message : 'Auto assign failed', 'error')
  }
}

async function runAssignSelected() {
  if (!canRunAssign.value || selectedIds.value.size === 0) return
  try {
    const res = await store.assignSelected(
      dutyDateAssign.value,
      selectedEventIdAssign.value!,
      Array.from(selectedIds.value)
    )
    message.showMessage(`Assigned ${res?.assigned ?? 0} member(s).`, 'success')
    selectedIds.value = new Set()
    await store.fetchAssignableMembers(genderAssign.value, groupAssign.value)
  } catch (e: unknown) {
    message.showMessage(e instanceof Error ? e.message : 'Assign failed', 'error')
  }
}

async function loadRoster() {
  if (!dutyDateMark.value || !selectedEventIdMark.value) return
  rosterLoaded.value = false
  try {
    await store.fetchMarkingRoster(dutyDateMark.value, selectedEventIdMark.value)
    const next: Record<string, MarkStatus> = {}
    for (const r of store.markingRoster) {
      next[r.member_id] = rosterStatusToMark(r.attendance_status)
    }
    markStatus.value = next
    rosterLoaded.value = true
  } catch (e: unknown) {
    message.showMessage(e instanceof Error ? e.message : 'Failed to load roster', 'error')
  }
}

async function submitMarks() {
  if (!dutyDateMark.value || !selectedEventIdMark.value) return
  const rows = store.markingRoster.map((r) => ({
    member_id: r.member_id,
    status: markStatus.value[r.member_id] ?? 'Present on Vardi'
  }))
  try {
    const res = await store.submitMorningAttendance(
      dutyDateMark.value,
      selectedEventIdMark.value,
      rows
    )
    message.showMessage(
      `Saved ${res?.processed ?? rows.length} attendance row(s).`,
      'success'
    )
    await loadRoster()
  } catch (e: unknown) {
    message.showMessage(e instanceof Error ? e.message : 'Save failed', 'error')
  }
}

const monthFirstDay = computed(() => {
  const y = reportYear.value
  const m = reportMonth.value
  return `${y}-${m}-01`
})

async function loadMonthly() {
  monthlyLoaded.value = false
  try {
    await store.fetchMonthlyReport(monthFirstDay.value)
    monthlyLoaded.value = true
  } catch (e: unknown) {
    message.showMessage(e instanceof Error ? e.message : 'Report failed', 'error')
  }
}

async function openMemberDetail(member: MorningMonthlyRow) {
  selectedMember.value = member
  detailModalVisible.value = true
  await store.fetchMemberDailyDetail(member.member_id, monthFirstDay.value)
}

watch(
  [genderAssign, groupAssign],
  async () => {
    if (!canAssign.value) return
    try {
      await store.fetchAssignableMembers(genderAssign.value, groupAssign.value)
    } catch {
      /* message store optional */
    }
  },
  { immediate: false }
)

// Pre-select already-assigned members when date + event are both chosen.
// This watch is non-immediate; the onMounted auto-event-selection path
// triggers it naturally when selectedEventIdAssign is set after mount.
watch(
  [dutyDateAssign, selectedEventIdAssign],
  async ([date, eventId]) => {
    if (!date || !eventId) {
      preAssignedIds.value = new Set()
      selectedIds.value = new Set()
      return
    }
    try {
      await store.fetchAssignedMemberIds(date, eventId)
      const ids = new Set(store.assignedMemberIds)
      preAssignedIds.value = ids
      selectedIds.value = new Set(ids) // copy so user edits don't affect preAssignedIds
    } catch (e: unknown) {
      message.showMessage(
        e instanceof Error ? e.message : 'Failed to load existing assignments',
        'error'
      )
    }
  }
)

watch(tab, (t) => {
  if (t === 'assign' && canAssign.value) {
    store.fetchAssignableMembers(genderAssign.value, groupAssign.value).catch(() => {})
  }
  if (t === 'report') {
    loadMonthly()
  }
})

onMounted(async () => {
  if (canAssign.value) tab.value = 'assign'
  else if (canMark.value) tab.value = 'mark'
  else tab.value = 'report'

  await eventsStore.fetchEvents()
  if (canAssign.value) {
    await store.fetchAssignableMembers(genderAssign.value, groupAssign.value)
  }
  // Auto-select the event if only one exists for today.
  // This triggers the watch([dutyDateAssign, selectedEventIdAssign]) watcher,
  // which will pre-populate selectedIds and preAssignedIds from the DB.
  if (eventsForSelectedDate.value.length === 1) {
    selectedEventIdAssign.value = eventsForSelectedDate.value[0].event_id
  }
  if (eventsForMarkDate.value.length === 1) {
    selectedEventIdMark.value = eventsForMarkDate.value[0].event_id
  }
})
</script>

<style scoped>
.morning-satsang__sticky-actions {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 12px 16px calc(12px + env(safe-area-inset-bottom, 0));
  background: rgb(var(--v-theme-surface));
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  z-index: 1004;
  max-width: 100%;
}

/* Leave space when sticky bar visible (mark tab with roster) */
.morning-satsang.pb-20 {
  padding-bottom: 5.5rem;
}

@media (min-width: 600px) {
  .morning-mark-radios :deep(.v-selection-control-group) {
    flex-direction: row;
    flex-wrap: wrap;
    column-gap: 1rem;
  }
}
</style>
