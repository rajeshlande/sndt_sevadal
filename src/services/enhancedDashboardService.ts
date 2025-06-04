import { ref, computed } from 'vue'
import { defineStore } from 'pinia'

// Enhanced interfaces for comprehensive dashboard
export interface MemberStats {
  totalMembers: number
  activeMembers: number
  softDeletedMembers: number
  newMembersThisMonth: number
  growthPercentage: number
}

export interface Event {
  id: string
  title: string
  date: string
  location: string
  type: 'workshop' | 'training' | 'meeting' | 'ceremony'
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled'
  attendees: number
  maxCapacity: number
}

export interface AttendanceRecord {
  id: string
  memberName: string
  memberId: string
  eventTitle: string
  eventId: string
  date: string
  status: 'Present' | 'Absent' | 'Present on Vardi' | 'Late' | 'Excused'
  checkInTime?: string
  notes?: string
}

export interface ChartData {
  labels: string[]
  datasets: {
    label: string
    data: number[]
    backgroundColor: string[]
    borderColor: string[]
    borderWidth: number
  }[]
}

export const useEnhancedDashboardService = defineStore('enhancedDashboard', () => {
  // Loading states
  const isLoadingStats = ref(false)
  const isLoadingEvents = ref(false)
  const isLoadingAttendance = ref(false)

  // Error states
  const statsError = ref<string | null>(null)
  const eventsError = ref<string | null>(null)
  const attendanceError = ref<string | null>(null)

  // Enhanced mock data
  const mockMemberStats: MemberStats = {
    totalMembers: 247,
    activeMembers: 198,
    softDeletedMembers: 49,
    newMembersThisMonth: 23,
    growthPercentage: 12.5
  }

  const mockEvents: Event[] = [
    {
      id: '1',
      title: 'Annual Spiritual Workshop',
      date: '2024-06-15',
      location: 'Main Auditorium, SNDT University',
      type: 'workshop',
      status: 'upcoming',
      attendees: 85,
      maxCapacity: 120
    },
    {
      id: '2',
      title: 'Leadership Training Program',
      date: '2024-06-18',
      location: 'Conference Hall A',
      type: 'training',
      status: 'upcoming',
      attendees: 42,
      maxCapacity: 60
    },
    {
      id: '3',
      title: 'Monthly Coordination Meeting',
      date: '2024-06-20',
      location: 'Meeting Room 101',
      type: 'meeting',
      status: 'upcoming',
      attendees: 28,
      maxCapacity: 35
    },
    {
      id: '4',
      title: 'Community Service Initiative',
      date: '2024-06-22',
      location: 'Local Community Center',
      type: 'ceremony',
      status: 'upcoming',
      attendees: 156,
      maxCapacity: 200
    },
    {
      id: '5',
      title: 'Volunteer Orientation Session',
      date: '2024-06-25',
      location: 'Training Room B',
      type: 'training',
      status: 'upcoming',
      attendees: 67,
      maxCapacity: 80
    }
  ]

  const mockAttendanceRecords: AttendanceRecord[] = [
    {
      id: '1',
      memberName: 'Priya Sharma',
      memberId: 'SM001',
      eventTitle: 'Annual Spiritual Workshop',
      eventId: '1',
      date: '2024-06-01',
      status: 'Present',
      checkInTime: '09:15 AM',
      notes: 'Active participation'
    },
    {
      id: '2',
      memberName: 'Rajesh Kumar',
      memberId: 'SM002',
      eventTitle: 'Leadership Training Program',
      eventId: '2',
      date: '2024-06-01',
      status: 'Present on Vardi',
      checkInTime: '09:30 AM',
      notes: 'On duty assignment'
    },
    {
      id: '3',
      memberName: 'Anita Patel',
      memberId: 'SM003',
      eventTitle: 'Monthly Coordination Meeting',
      eventId: '3',
      date: '2024-06-01',
      status: 'Late',
      checkInTime: '10:45 AM',
      notes: 'Traffic delay'
    },
    {
      id: '4',
      memberName: 'Vikram Singh',
      memberId: 'SM004',
      eventTitle: 'Community Service Initiative',
      eventId: '4',
      date: '2024-06-01',
      status: 'Absent',
      notes: 'Medical emergency'
    },
    {
      id: '5',
      memberName: 'Meera Joshi',
      memberId: 'SM005',
      eventTitle: 'Volunteer Orientation Session',
      eventId: '5',
      date: '2024-06-01',
      status: 'Present',
      checkInTime: '09:00 AM',
      notes: 'Early arrival'
    },
    {
      id: '6',
      memberName: 'Arjun Reddy',
      memberId: 'SM006',
      eventTitle: 'Annual Spiritual Workshop',
      eventId: '1',
      date: '2024-05-30',
      status: 'Present',
      checkInTime: '09:10 AM'
    },
    {
      id: '7',
      memberName: 'Kavita Nair',
      memberId: 'SM007',
      eventTitle: 'Leadership Training Program',
      eventId: '2',
      date: '2024-05-30',
      status: 'Excused',
      notes: 'Prior approval for absence'
    },
    {
      id: '8',
      memberName: 'Suresh Gupta',
      memberId: 'SM008',
      eventTitle: 'Monthly Coordination Meeting',
      eventId: '3',
      date: '2024-05-30',
      status: 'Present',
      checkInTime: '09:25 AM'
    }
  ]

  // Chart data for attendance analytics
  const attendanceChartData: ChartData = {
    labels: ['Present', 'Absent', 'Present on Vardi', 'Late', 'Excused'],
    datasets: [{
      label: 'Attendance Distribution',
      data: [65, 15, 12, 5, 3],
      backgroundColor: [
        '#4CAF50',
        '#F44336',
        '#2196F3',
        '#FF9800',
        '#9C27B0'
      ],
      borderColor: [
        '#388E3C',
        '#D32F2F',
        '#1976D2',
        '#F57C00',
        '#7B1FA2'
      ],
      borderWidth: 2
    }]
  }

  // API simulation functions
  const getMemberStats = async (): Promise<MemberStats> => {
    isLoadingStats.value = true
    statsError.value = null
    
    try {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1200))
      
      // Simulate occasional error (5% chance)
      if (Math.random() < 0.05) {
        throw new Error('Failed to fetch member statistics')
      }
      
      return mockMemberStats
    } catch (error) {
      statsError.value = error instanceof Error ? error.message : 'Unknown error occurred'
      throw error
    } finally {
      isLoadingStats.value = false
    }
  }

  const getEvents = async (limit: number = 5): Promise<Event[]> => {
    isLoadingEvents.value = true
    eventsError.value = null
    
    try {
      await new Promise(resolve => setTimeout(resolve, 800))
      
      if (Math.random() < 0.05) {
        throw new Error('Failed to fetch events data')
      }
      
      return mockEvents.slice(0, limit)
    } catch (error) {
      eventsError.value = error instanceof Error ? error.message : 'Unknown error occurred'
      throw error
    } finally {
      isLoadingEvents.value = false
    }
  }

  const getAttendanceRecords = async (
    dateFrom?: string, 
    dateTo?: string, 
    limit: number = 10
  ): Promise<AttendanceRecord[]> => {
    isLoadingAttendance.value = true
    attendanceError.value = null
    
    try {
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      if (Math.random() < 0.05) {
        throw new Error('Failed to fetch attendance records')
      }
      
      let filteredRecords = mockAttendanceRecords
      
      // Apply date filtering if provided
      if (dateFrom || dateTo) {
        filteredRecords = mockAttendanceRecords.filter(record => {
          const recordDate = new Date(record.date)
          const fromDate = dateFrom ? new Date(dateFrom) : new Date('1900-01-01')
          const toDate = dateTo ? new Date(dateTo) : new Date('2100-12-31')
          
          return recordDate >= fromDate && recordDate <= toDate
        })
      }
      
      return filteredRecords.slice(0, limit)
    } catch (error) {
      attendanceError.value = error instanceof Error ? error.message : 'Unknown error occurred'
      throw error
    } finally {
      isLoadingAttendance.value = false
    }
  }

  const getAttendanceChartData = async (): Promise<ChartData> => {
    await new Promise(resolve => setTimeout(resolve, 600))
    return attendanceChartData
  }

  // Computed properties for analytics
  const attendanceRate = computed(() => {
    const totalRecords = mockAttendanceRecords.length
    const presentRecords = mockAttendanceRecords.filter(
      record => record.status === 'Present' || record.status === 'Present on Vardi'
    ).length
    
    return totalRecords > 0 ? Math.round((presentRecords / totalRecords) * 100) : 0
  })

  const upcomingEventsCount = computed(() => {
    return mockEvents.filter(event => event.status === 'upcoming').length
  })

  return {
    // State
    isLoadingStats,
    isLoadingEvents,
    isLoadingAttendance,
    statsError,
    eventsError,
    attendanceError,
    
    // Methods
    getMemberStats,
    getEvents,
    getAttendanceRecords,
    getAttendanceChartData,
    
    // Computed
    attendanceRate,
    upcomingEventsCount
  }
})