import { defineStore } from 'pinia'

interface MemberStats {
  totalMembers: number
  activeMembers: number
  newMembers: number
}

interface Event {
  id: string
  title: string
  date: string
  location: string
  type: 'workshop' | 'training' | 'meeting'
}

interface Attendance {
  id: string
  memberName: string
  date: string
  status: 'Present' | 'Absent' | 'Present on Vardi' | 'Not Marked'
}

export const useDashboardService = defineStore('dashboard', () => {
  // Mock data
  const mockMemberStats = {
    totalMembers: 150,
    activeMembers: 120,
    newMembers: 15
  }

  const mockEvents: Event[] = [
    {
      id: '1',
      title: 'Monthly Workshop',
      date: '2024-03-25',
      location: 'Community Hall',
      type: 'workshop'
    },
    {
      id: '2',
      title: 'Volunteer Training',
      date: '2024-03-28',
      location: 'Training Room',
      type: 'training'
    },
    {
      id: '3',
      title: 'Monthly Meeting',
      date: '2024-04-01',
      location: 'Conference Room',
      type: 'meeting'
    }
  ]

  const mockAttendance: Attendance[] = [
    {
      id: '1',
      memberName: 'John Doe',
      date: '2024-03-25',
      status: 'Present'
    },
    {
      id: '2',
      memberName: 'Jane Smith',
      date: '2024-03-25',
      status: 'Present on Vardi'
    },
    {
      id: '3',
      memberName: 'Bob Johnson',
      date: '2024-03-25',
      status: 'Absent'
    }
  ]

  // Get member statistics
  const getMemberStats = async (): Promise<MemberStats> => {
    await new Promise(resolve => setTimeout(resolve, 1000)) // Simulate API delay
    return mockMemberStats
  }

  // Get upcoming events
  const getEvents = async (): Promise<Event[]> => {
    await new Promise(resolve => setTimeout(resolve, 1000)) // Simulate API delay
    return mockEvents
  }

  // Get attendance records
  const getAttendance = async (): Promise<Attendance[]> => {
    await new Promise(resolve => setTimeout(resolve, 1000)) // Simulate API delay
    return mockAttendance
  }

  return {
    getMemberStats,
    getEvents,
    getAttendance
  }
})
