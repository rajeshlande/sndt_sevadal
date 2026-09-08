/**
 * @docs Morning Satsang attendance module
 * Module at /morning-satsang-attendance: duty assign (auto rotation + multi-select), card marking
 * (Present on Vardi / Present / Absent), and monthly report via RPCs get_monthly_morning_report,
 * get_member_morning_detail, get_monthly_morning_summary_stats. Tables: morning_satsang_duty,
 * morning_satsang_attendance. Assign tab pre-selects members already on roster (v0.6.1).
 * @date 2026-04-12
 * @tags morning-satsang, attendance, rpc
 */
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase } from '@/lib/supabase'

export interface MorningAssignableMember {
  member_id: string
  full_name: string
  gender: string | null
  group_local: string | null
  last_duty_date: string | null
}

export interface MorningMarkingRow {
  member_id: string
  full_name: string
  gender: string | null
  group_local: string | null
  attendance_status: string | null
  attendance_time: string | null
}

export interface MorningMonthlyRow {
  member_id: string
  full_name: string
  gender: string | null
  total_duty: number
  present_count: number
  absent_count: number
  attendance_percentage: number
}

export interface MemberDailyDetail {
  duty_date: string
  day_of_week: string
  status: string
  remarks: string | null
  event_name: string | null
}

export interface MonthlySummaryStats {
  total_members: number
  total_duties: number
  avg_attendance: number
  perfect_attendance_count: number
}

function toGenderRpcFilter(v: string | null): string | null {
  if (!v || v === '') return null
  return v === 'male' ? 'Male' : v === 'female' ? 'Female' : v
}

export const useMorningSatsangStore = defineStore('morningSatsang', () => {
  const loading = ref(false)
  const assignableMembers = ref<MorningAssignableMember[]>([])
  const markingRoster = ref<MorningMarkingRow[]>([])
  const monthlyReport = ref<MorningMonthlyRow[]>([])
  const memberDailyDetail = ref<MemberDailyDetail[]>([])
  const summaryStats = ref<MonthlySummaryStats | null>(null)
  const memberDetailLoading = ref(false)
  const assignedMemberIds = ref<string[]>([])

  const fetchAssignableMembers = async (genderFilter: string | null, groupLocal: string | null) => {
    loading.value = true
    try {
      const { data, error } = await supabase.rpc('list_morning_members_for_assignment', {
        p_gender: toGenderRpcFilter(genderFilter),
        p_group_local: groupLocal && groupLocal !== '' ? groupLocal : null
      })
      if (error) throw error
      assignableMembers.value = (data as MorningAssignableMember[]) || []
    } finally {
      loading.value = false
    }
  }

  const assignAuto = async (dutyDate: string, eventId: string, limit: number) => {
    loading.value = true
    try {
      const { data, error } = await supabase.rpc('assign_morning_vardi', {
        p_date: dutyDate,
        p_event_id: eventId,
        p_limit: limit
      })
      if (error) throw error
      return data as { success?: boolean; assigned?: number }
    } finally {
      loading.value = false
    }
  }

  const assignSelected = async (dutyDate: string, eventId: string, memberIds: string[]) => {
    loading.value = true
    try {
      const { data, error } = await supabase.rpc('assign_morning_duty_selected', {
        p_date: dutyDate,
        p_event_id: eventId,
        p_member_ids: memberIds
      })
      if (error) throw error
      return data as { success?: boolean; assigned?: number }
    } finally {
      loading.value = false
    }
  }

  const fetchMarkingRoster = async (dutyDate: string, eventId: string) => {
    loading.value = true
    try {
      const { data, error } = await supabase.rpc('get_morning_marking_roster', {
        p_duty_date: dutyDate,
        p_event_id: eventId
      })
      if (error) throw error
      markingRoster.value = (data as MorningMarkingRow[]) || []
    } finally {
      loading.value = false
    }
  }

  const submitMorningAttendance = async (
    dutyDate: string,
    eventId: string,
    rows: { member_id: string; status: string }[]
  ) => {
    loading.value = true
    try {
      const payload = rows.map((r) => ({
        member_id: r.member_id,
        attendance_date: dutyDate,
        event_id: eventId,
        status: r.status,
        check_in_method: 'manual'
      }))
      const { data, error } = await supabase.rpc('mark_morning_attendance', {
        p_payload: payload
      })
      if (error) throw error
      return data as { success?: boolean; processed?: number }
    } finally {
      loading.value = false
    }
  }

  const fetchMonthlyReport = async (monthFirstDay: string) => {
    loading.value = true
    try {
      const { data, error } = await supabase.rpc('get_monthly_morning_report', {
        p_month: monthFirstDay
      })
      if (error) throw error
      monthlyReport.value =
        (data as MorningMonthlyRow[] | null)?.map((r) => ({
          member_id: r.member_id,
          full_name: r.full_name,
          gender: r.gender ?? null,
          total_duty: Number(r.total_duty),
          present_count: Number(r.present_count),
          absent_count: Number(r.absent_count),
          attendance_percentage: Number(r.attendance_percentage)
        })) || []
    } finally {
      loading.value = false
    }
  }

  const fetchMemberDailyDetail = async (memberId: string, monthFirstDay: string) => {
    memberDetailLoading.value = true
    try {
      const { data, error } = await supabase.rpc('get_member_morning_detail', {
        p_member_id: memberId,
        p_month: monthFirstDay
      })
      if (error) throw error
      memberDailyDetail.value = (data as MemberDailyDetail[]) || []
      return memberDailyDetail.value
    } finally {
      memberDetailLoading.value = false
    }
  }

  const fetchMonthlySummaryStats = async (monthFirstDay: string) => {
    try {
      const { data, error } = await supabase.rpc('get_monthly_morning_summary_stats', {
        p_month: monthFirstDay
      })
      if (error) throw error
      const statsData = data as Array<{
        total_members: number
        total_duties: number
        avg_attendance: number
        perfect_attendance_count: number
      }> | null
      if (statsData && statsData.length > 0) {
        summaryStats.value = {
          total_members: Number(statsData[0].total_members),
          total_duties: Number(statsData[0].total_duties),
          avg_attendance: Number(statsData[0].avg_attendance),
          perfect_attendance_count: Number(statsData[0].perfect_attendance_count)
        }
      }
    } catch (error) {
      console.error('Error fetching summary stats:', error)
      summaryStats.value = null
    }
  }

  const fetchAssignedMemberIds = async (dutyDate: string, eventId: string): Promise<void> => {
    const { data, error } = await supabase.rpc('get_morning_marking_roster', {
      p_duty_date: dutyDate,
      p_event_id: eventId
    })
    if (error) throw error
    assignedMemberIds.value = ((data as MorningMarkingRow[]) || []).map((r) => r.member_id)
  }

  return {
    loading,
    assignableMembers,
    markingRoster,
    monthlyReport,
    memberDailyDetail,
    summaryStats,
    memberDetailLoading,
    assignedMemberIds,
    fetchAssignableMembers,
    assignAuto,
    assignSelected,
    fetchMarkingRoster,
    submitMorningAttendance,
    fetchMonthlyReport,
    fetchMemberDailyDetail,
    fetchMonthlySummaryStats,
    fetchAssignedMemberIds
  }
})
