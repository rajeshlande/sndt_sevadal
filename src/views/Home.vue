<template>
  <v-container fluid class="pa-4">
    <!-- Page Title -->
    <v-row>
      <v-col>
        <h2 class="text-h4 font-weight-bold mb-4">Sevadal Dashboard</h2>
      </v-col>
    </v-row>

    <!-- Stats Cards -->
    <v-row>
      <v-col cols="12" sm="4">
        <v-card class="pa-4">
          <v-icon size="48" color="primary">mdi-account-group</v-icon>
          <div class="text-h4 mt-2">{{ stats.totalMembers }}</div>
          <div class="text-caption">Total Members</div>
        </v-card>
      </v-col>
      
      <v-col cols="12" sm="4">
        <v-card class="pa-4">
          <v-icon size="48" color="success">mdi-calendar</v-icon>
          <div class="text-h4 mt-2">{{ stats.upcomingEvents }}</div>
          <div class="text-caption">Upcoming Events</div>
        </v-card>
      </v-col>

      <v-col cols="12" sm="4">
        <v-card class="pa-4">
          <v-icon size="48" color="info">mdi-chart-line</v-icon>
          <div class="text-h4 mt-2">{{ stats.attendanceRate }}%</div>
          <div class="text-caption">Attendance Rate</div>
        </v-card>
      </v-col>
    </v-row>

    <!-- Events List -->
    <v-row class="mt-4">
      <v-col>
        <v-card>
          <v-card-title>
            <v-icon class="mr-2">mdi-calendar</v-icon>
            Upcoming Events
            <v-spacer></v-spacer>
            <v-btn icon>
              <v-icon>mdi-dots-vertical</v-icon>
            </v-btn>
          </v-card-title>
          <v-card-text>
            <v-list>
              <v-list-item v-for="event in events" :key="event.id">
                <template v-slot:prepend>
                  <v-icon :color="event.type === 'workshop' ? 'primary' : event.type === 'training' ? 'success' : event.type === 'meeting' ? 'info' : 'grey'">
                    mdi-calendar
                  </v-icon>
                </template>
                <v-list-item-title>{{ event.title }}</v-list-item-title>
                <v-list-item-subtitle>
                  <span class="text-caption">{{ event.date }}</span>
                  <br>
                  <span class="text-caption">{{ event.location }}</span>
                </v-list-item-subtitle>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Attendance Report -->
    <v-row class="mt-4">
      <v-col>
        <v-card>
          <v-card-title>
            <v-icon class="mr-2">mdi-account-clock</v-icon>
            Attendance Report
            <v-spacer></v-spacer>
            <v-menu offset-y>
              <template v-slot:activator="{ props }">
                <v-btn icon v-bind="props">
                  <v-icon>mdi-filter</v-icon>
                </v-btn>
              </template>
              <v-list>
                <v-list-item>
                  <v-list-item-title>Filter by Date</v-list-item-title>
                </v-list-item>
                <v-list-item>
                  <v-list-item-title>Filter by Member</v-list-item-title>
                </v-list-item>
              </v-list>
            </v-menu>
          </v-card-title>
          <v-card-text>
            <v-data-table
              :headers="[
                { title: 'Member Name', key: 'memberName' },
                { title: 'Date', key: 'date' },
                { title: 'Status', key: 'status' }
              ]"
              :items="attendance"
              :items-per-page="5"
              class="elevation-1"
             no-data-text="Nothing here yet — change filters or add data">
              <template v-slot:item.status="{ item }">
                <v-chip
                  :color="getStatusColor(item.raw?.status || item.status)"
                  small
                >
                  {{ item.raw?.status || item.status }}
                </v-chip>
              </template>
            </v-data-table>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useDashboardService } from '../services/dashboardService'

const { getMemberStats, getEvents, getAttendance } = useDashboardService()

// State
const stats = ref({
  totalMembers: 0,
  upcomingEvents: 0,
  attendanceRate: 0
})

interface Event {
  id: string;
  type: 'workshop' | 'training' | 'meeting' | 'other';
  title: string;
  date: string;
  location: string;
}

interface Attendance {
  id: string;
  status: string;
  raw?: {
    status: string;
  };
}

const events = ref<Event[]>([])
const attendance = ref<Attendance[]>([])

// Helper functions
const getStatusColor = (status: string) => {
  switch (status) {
    case 'Present':
      return 'success'
    case 'Absent':
      return 'error'
    case 'Present on Vardi':
      return 'info'
    default:
      return 'grey'
  }
}

// Load data
const loadData = async () => {
  try {
    const memberStats = await getMemberStats()
    stats.value = {
      totalMembers: memberStats.totalMembers,
      upcomingEvents: events.value.length,
      attendanceRate: 85 // Static for now
    }
    
    events.value = await getEvents()
    attendance.value = await getAttendance()
  } catch (error) {
    console.error('Error loading dashboard data:', error)
  }
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.welcome-card {
  background: rgb(var(--v-theme-primary));
  color: white;
}

.stat-card {
  transition: transform 0.2s;
}

@media (hover: hover) and (pointer: fine) {
  .stat-card:hover {
    transform: translateY(-5px);
  }
}

.stat-card:active {
  transform: scale(0.97);
}

.v-card-title {
  font-size: 1.25rem;
  font-weight: 600;
}

.v-timeline-item__body {
  margin-bottom: 1rem;
}
</style> 