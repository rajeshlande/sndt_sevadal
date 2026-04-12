import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase } from '@/lib/supabase'
import { format } from 'date-fns'

interface AttendanceWithMember {
  id: string
  event_id: string
  member_id: string
  attendance_status: 'Present' | 'Present on Vardi' | 'Absent'
  sevadal_members: {
    id: string
    gender: 'male' | 'female'
  } | null
}

interface DisplayEvent {
  id: number
  event_id: string
  event_name: string
  event_date: string
  location: string
  total_attendance: number
  male_attendance: number
  female_attendance: number
  male_percentage: number
  female_percentage: number
}

interface DashboardStats {
  totalMembers: number
  activeMembers: number
  activeMaleMembers: number
  activeFemaleMembers: number
  growthPercentage: number
  totalEvents: number
  eventsThisMonth: number
  upcomingEvents: number
  totalAttendance: number
  recentEventAttendance: number
  attendanceRate: number
  recentEventDate?: string
  recentEventMaleAttendance: number
  recentEventFemaleAttendance: number
  recentEventName?: string
}

interface AttendanceSummary {
  presentToday: number
  absentToday: number
  totalToday: number
  monthlyGrowth: number
  averageMonthlyAttendance: number
  monthlyAttendanceRate: number
}

export const useDashboardStore = defineStore('dashboard', () => {
  const stats = ref<DashboardStats | null>(null)
  const events = ref<DisplayEvent[]>([])
  const summary = ref<AttendanceSummary | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const lastFetchTime = ref<number>(0)
  const FETCH_INTERVAL = 5 * 60 * 1000 // 5 minutes in milliseconds

  // Reset store state
  const resetStore = () => {
    stats.value = null
    events.value = []
    summary.value = null
    lastFetchTime.value = 0
    error.value = null
  }

  const shouldRefetch = computed(() => {
    const now = Date.now()
    return now - lastFetchTime.value > FETCH_INTERVAL
  })

  const fetchDashboardStats = async (force = false) => {
    if (!force && !shouldRefetch.value && stats.value) {
      console.log('Using cached dashboard stats')
      return stats.value
    }

    try {
      loading.value = true
      error.value = null
      console.log('Fetching fresh dashboard stats via RPC...')

      const { data, error: statsError } = await supabase.rpc('get_dashboard_stats')

      if (statsError) {
        console.error('Error fetching dashboard stats:', statsError)
        throw statsError
      }

      if (!data) {
        throw new Error('No dashboard stats returned from RPC')
      }

      stats.value = data as DashboardStats
      lastFetchTime.value = Date.now()
      return stats.value
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'An error occurred'
      console.error('Error in fetchDashboardStats:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const fetchRecentEvents = async (force = false) => {
    if (!force && !shouldRefetch.value && events.value.length > 0) {
      console.log('Using cached recent events')
      return events.value
    }

    try {
      loading.value = true
      error.value = null
      console.log('Fetching fresh recent events...')

      // First fetch recent events (exclude Morning Satsang)
      const { data: eventsData, error: eventsError } = await supabase
        .from('events')
        .select('*')
        .lte('event_date', new Date().toISOString().split('T')[0])
        .neq('category', 'Morning Satsang')
        .not('event_name', 'ilike', '%morning satsang%')
        .order('event_date', { ascending: false })
        .limit(5)

      if (eventsError) {
        console.error('Error fetching recent events:', eventsError)
        throw eventsError
      }

      // Then fetch attendance data for these events
      const eventIds = eventsData?.map(event => event.event_id) || []
      const { data: attendanceData, error: attendanceError } = await supabase
        .from('sevadal_attendance')
        .select(`id, event_id, member_id, attendance_status, sevadal_members!member_id (id, gender)`)
        .in('event_id', eventIds)

      if (attendanceError) {
        console.error('Error fetching attendance:', attendanceError)
        throw attendanceError
      }

      // Process events with attendance data
      const processedEvents = (eventsData || []).map(event => {
        const eventAttendance = (attendanceData as unknown as AttendanceWithMember[]).filter(a => a.event_id === event.event_id) || []
        const totalAttendance = eventAttendance.length
        
        // Calculate gender-based attendance
        const maleAttendance = eventAttendance.filter(a =>
          a.sevadal_members && a.sevadal_members.gender === 'male' &&
          (a.attendance_status === 'Present' || a.attendance_status === 'Present on Vardi')
        ).length

        const femaleAttendance = eventAttendance.filter(a =>
          a.sevadal_members && a.sevadal_members.gender === 'female' &&
          (a.attendance_status === 'Present' || a.attendance_status === 'Present on Vardi')
        ).length
        
        // Calculate percentages
        const malePercentage = totalAttendance ? (maleAttendance / totalAttendance) * 100 : 0
        const femalePercentage = totalAttendance ? (femaleAttendance / totalAttendance) * 100 : 0

        return {
          id: Number(event.event_id),
          event_id: event.event_id,
          event_name: String(event.event_name),
          event_date: String(event.event_date),
          location: String(event.location),
          total_attendance: totalAttendance,
          male_attendance: maleAttendance,
          female_attendance: femaleAttendance,
          male_percentage: Math.round(malePercentage * 100) / 100,
          female_percentage: Math.round(femalePercentage * 100) / 100
        } as DisplayEvent
      })

      console.log('Recent events loaded:', processedEvents)
      events.value = processedEvents
      lastFetchTime.value = Date.now()
      return processedEvents
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'An error occurred'
      console.error('Error fetching recent events:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const fetchAttendanceSummary = async (force = false) => {
    if (!force && !shouldRefetch.value && summary.value) {
      console.log('Using cached attendance summary')
      return summary.value
    }

    try {
      loading.value = true
      error.value = null
      console.log('Fetching fresh attendance summary...')

      const today = new Date()
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
      const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1)

      // Fetch today's attendance
      const { data: todayData, error: todayError } = await supabase
        .from('sevadal_attendance')
        .select('attendance_status')
        .eq('attendance_date', format(today, 'yyyy-MM-dd'))

      if (todayError) throw todayError

      const presentToday = todayData.filter(a => a.attendance_status === 'Present').length
      const absentToday = todayData.filter(a => a.attendance_status === 'Absent').length
      const totalToday = todayData.length

      // Fetch current month's attendance
      const { data: currentMonthData, error: currentMonthError } = await supabase
        .from('sevadal_attendance')
        .select('attendance_date, attendance_status')
        .gte('attendance_date', format(startOfMonth, 'yyyy-MM-dd'))
        .lte('attendance_date', format(today, 'yyyy-MM-dd'))

      if (currentMonthError) throw currentMonthError

      // Fetch last month's attendance
      const { data: lastMonthData, error: lastMonthError } = await supabase
        .from('sevadal_attendance')
        .select('attendance_date, attendance_status')
        .gte('attendance_date', format(lastMonth, 'yyyy-MM-dd'))
        .lt('attendance_date', format(startOfMonth, 'yyyy-MM-dd'))

      if (lastMonthError) throw lastMonthError

      // Calculate monthly stats
      const currentMonthPresent = currentMonthData.filter(a => a.attendance_status === 'Present').length
      const lastMonthPresent = lastMonthData.filter(a => a.attendance_status === 'Present').length

      // Calculate monthly growth
      const monthlyGrowth = lastMonthPresent
        ? ((currentMonthPresent - lastMonthPresent) / lastMonthPresent) * 100
        : 0

      // Calculate average monthly attendance
      const averageMonthlyAttendance = currentMonthPresent

      // Calculate monthly attendance rate
      const monthlyAttendanceRate = totalToday
        ? (presentToday / totalToday) * 100
        : 0

      const summaryData = {
        presentToday,
        absentToday,
        totalToday,
        monthlyGrowth: Math.round(monthlyGrowth * 100) / 100,
        averageMonthlyAttendance,
        monthlyAttendanceRate: Math.round(monthlyAttendanceRate * 100) / 100
      }

      summary.value = summaryData
      lastFetchTime.value = Date.now()
      return summaryData
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'An error occurred'
      console.error('Error fetching attendance summary:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const refreshAll = async () => {
    try {
      loading.value = true
      error.value = null
      console.log('Refreshing all dashboard data...')
      
      // Reset store state before fetching fresh data
      resetStore()
      
      // Fetch all data in parallel
      const [statsData, eventsData, summaryData] = await Promise.all([
        fetchDashboardStats(true),
        fetchRecentEvents(true),
        fetchAttendanceSummary(true)
      ])

      console.log('Dashboard data refreshed successfully:', {
        stats: statsData,
        events: eventsData,
        summary: summaryData
      })

      return {
        stats: statsData,
        events: eventsData,
        summary: summaryData
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'An error occurred'
      console.error('Error refreshing dashboard data:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  return {
    stats,
    events,
    summary,
    loading,
    error,
    fetchDashboardStats,
    fetchRecentEvents,
    fetchAttendanceSummary,
    refreshAll,
    resetStore
  }
}) 