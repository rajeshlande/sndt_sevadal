// ============================================================================
// src/types/database.ts — generated-by-hand Supabase Database types
// Source of truth: /schema.sql (v1.0.0, 2026-12-16)
//
// NOTE ON NULLABILITY: types here are intentionally "optimistic" (nullable
// text columns typed as `string`) to match how the app consumes data today.
// A strictness pass that mirrors exact DDL nullability is tracked in
// IMPROVEMENT_PLAN.md (2.5 follow-up). Insert/Update are Partial so existing
// create/update call-sites keep compiling while defaults apply server-side.
//
// All functions/views here match schema.sql — `upsert_attendance_record`
// (§10.11) was captured from the live DB 2026-12-17; `sevadal_attendance_view`
// is §8.1. No live-only objects remain.
// ============================================================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

// --- Row shapes -------------------------------------------------------------

export type ProfileRow = {
  id: string
  full_name: string
  avatar_url: string
  bio: string
  phone: string
  address: string
  city: string
  state: string
  country: string
  postal_code: string
  created_at: string
  updated_at: string
}

export type UserRow = {
  id: string
  full_name: string
  email: string
  role: string
  unit_id: string
  created_at: string
  updated_at: string
}

export type UserSettingsRow = {
  id: string
  user_id: string
  settings: Json
  created_at: string
  updated_at: string
}

export type NotificationRow = {
  id: string
  user_id: string
  type: string
  title: string
  message: string
  read: boolean
  link: string
  created_at: string
  updated_at: string
}

export type ZoneRow = {
  id: string
  zone_name: string
  zone_incharge_name: string | null
  contact_no: string | null
  created_at: string
  updated_at: string
}

export type KshetraRow = {
  id: string
  kshetra_name: string
  kshetra_incharge_name: string | null
  contact_no: string | null
  zone_id: string | null
  created_at: string
  updated_at: string
}

export type UnitRow = {
  id: string
  number: number
  name: string
  kshetra_id: string
  created_at: string
}

export type SevadalMemberRow = {
  id: string
  new_p_no: string
  full_name: string
  date_of_admission: string
  father_name: string
  date_of_birth: string
  qualification: string
  occupation: string
  address: string
  contact_no: string
  blood_group: string
  date_of_belt_badges: string
  remarks: string
  date_of_enrollment: string
  date_of_deletion: string
  unit_id: string
  gender: string
  email: string
  status: string
  registration_status: string
  designation: string
  group_local: string
  created_by: string
  updated_by: string
  qr_code: string
  created_at: string
  updated_at: string
}

export type EventRow = {
  event_id: string
  event_name: string
  event_date: string
  location: string
  created_by: string
  created_at: string
  updated_at: string
  remarks: string
  category: string
  participation_gender: string
}

export type SevadalAttendanceRow = {
  id: string
  event_id: string
  member_id: string
  attendance_status: string
  attendance_time: string
  attendance_date: string
  marked_by: string
  updated_by: string
  remarks: string
  check_in_method: string
  qr_scanned_at: string
  created_at: string
  updated_at: string
}

export type IdCardRow = {
  id: string
  member_id: string
  card_number: string
  qr_code: string
  full_name: string
  new_p_no: string
  contact_no: string
  gender: string
  issue_date: string
  expiry_date: string
  status: string
  issued_by: string
  collected_date: string
  collected_by: string
  collection_reason: string
  replacement_reason: string
  notes: string
  created_at: string
  updated_at: string
}

export type IdCardTransactionRow = {
  id: string
  id_card_id: string
  transaction_type: string
  transaction_date: string
  performed_by: string
  full_name: string
  new_p_no: string
  notes: string
  old_status: string
  new_status: string
  created_at: string
}

export type MorningSatsangDutyRow = {
  id: string
  event_id: string
  duty_date: string
  member_id: string
  new_p_no: string
  full_name: string
  contact_no: string
  gender: string
  group_local: string
  registration_status: string
  status: string
  created_by: string
  created_at: string
}

export type MorningSatsangAttendanceRow = {
  id: string
  member_id: string
  attendance_date: string
  attendance_status: string
  remarks: string
  created_at: string
  marked_by: string
  event_id: string
  attendance_time: string
  updated_at: string
  updated_by: string
  absent_reason: string
  check_in_method: string
  qr_scanned_at: string
}

export type SchemaVersionRow = {
  version: string
  applied_at: string
  description: string
  source: string
}

// --- RPC JSON shapes --------------------------------------------------------

export type DashboardStatsResult = {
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
  recentEventDate: string | null
  recentEventName: string | null
  recentEventMaleAttendance: number
  recentEventFemaleAttendance: number
  attendanceRate: number
}

export type EventAttendanceSummary = {
  total_members: number
  present_count: number
  absent_count: number
  male_present: number
  female_present: number
  attendance_rate: number
}

export type EventAttendanceUnitStat = {
  unit_id: string
  unit_number: number
  unit_name: string
  total_members: number
  present_members: number
  male_present: number
  female_present: number
  attendance_rate: number
}

export type EventAttendanceMemberRow = {
  id: string
  member_id: string
  full_name: string
  gender: string
  designation: string
  group_local: string
  unit_id: string
  unit_number: number
  unit_name: string
  attendance_status: string
  attendance_time: string | null
}

export type EventAttendanceDataResult = {
  event: {
    event_id: string
    event_name: string
    event_date: string
    location: string
    category: string
  } | null
  summary: EventAttendanceSummary | null
  unit_statistics: EventAttendanceUnitStat[]
  member_attendance: EventAttendanceMemberRow[]
}

export type AttendanceReportEventRow = {
  event_id: string
  event_name: string
  event_date: string
  location: string
  total_attendance: number
  present_count: number
  absent_count: number
}

export type AttendanceReportDetailRow = {
  event_id: string
  event_name: string
  event_date: string
  attendance_status: string
  attendance_time: string | null
  remarks: string | null
}

export type AttendanceReportMemberRow = {
  member_id: string
  full_name: string
  gender: string
  designation: string
  group_local: string
  date_of_admission: string | null
  date_of_belt_badges: string | null
  date_of_enrollment: string | null
  present_count: number
  present_on_vardi_count: number
  absent_count: number
  total_events: number
  attendance_percentage: number
  attendance_details: AttendanceReportDetailRow[]
}

export type AttendanceReportResult = {
  summary: {
    total_events: number
    total_members: number
    date_range: { start: string; end: string }
  }
  events: AttendanceReportEventRow[]
  member_stats: AttendanceReportMemberRow[]
  pagination: { limit: number; offset: number; total_members: number }
}

// --- Table helper ------------------------------------------------------------

type Relationship = {
  foreignKeyName: string
  columns: string[]
  isOneToOne?: boolean
  referencedRelation: string
  referencedColumns: string[]
}

type Table<Row, Rel extends Relationship[] = []> = {
  Row: Row
  Insert: Partial<Row>
  Update: { [K in keyof Row]?: Row[K] | null }
  Relationships: Rel
}

// --- Database ---------------------------------------------------------------

export type Database = {
  public: {
    Tables: {
      profiles: Table<ProfileRow>
      users: Table<UserRow>
      user_settings: Table<UserSettingsRow>
      notifications: Table<NotificationRow>
      units: Table<UnitRow>
      zones: Table<ZoneRow>
      kshetras: Table<KshetraRow>
      sevadal_members: Table<SevadalMemberRow>
      events: Table<EventRow, [
        { foreignKeyName: 'events_created_by_fkey'; columns: ['created_by']; referencedRelation: 'users'; referencedColumns: ['id'] }
      ]>
      sevadal_attendance: Table<SevadalAttendanceRow, [
        { foreignKeyName: 'sevadal_attendance_member_id_fkey'; columns: ['member_id']; referencedRelation: 'sevadal_members'; referencedColumns: ['id'] },
        { foreignKeyName: 'sevadal_attendance_event_id_fkey'; columns: ['event_id']; referencedRelation: 'events'; referencedColumns: ['event_id'] }
      ]>
      id_cards: Table<IdCardRow, [
        { foreignKeyName: 'id_cards_member_id_fkey'; columns: ['member_id']; referencedRelation: 'sevadal_members'; referencedColumns: ['id'] },
        { foreignKeyName: 'id_cards_issued_by_fkey'; columns: ['issued_by']; referencedRelation: 'users'; referencedColumns: ['id'] }
      ]>
      id_card_transactions: Table<IdCardTransactionRow, [
        { foreignKeyName: 'id_card_transactions_id_card_id_fkey'; columns: ['id_card_id']; referencedRelation: 'id_cards'; referencedColumns: ['id'] },
        { foreignKeyName: 'id_card_transactions_performed_by_fkey'; columns: ['performed_by']; referencedRelation: 'users'; referencedColumns: ['id'] }
      ]>
      morning_satsang_duty: Table<MorningSatsangDutyRow, [
        { foreignKeyName: 'morning_satsang_duty_event_id_fkey'; columns: ['event_id']; referencedRelation: 'events'; referencedColumns: ['event_id'] },
        { foreignKeyName: 'morning_satsang_duty_member_id_fkey'; columns: ['member_id']; referencedRelation: 'sevadal_members'; referencedColumns: ['id'] },
        { foreignKeyName: 'morning_satsang_duty_created_by_fkey'; columns: ['created_by']; referencedRelation: 'users'; referencedColumns: ['id'] }
      ]>
      morning_satsang_attendance: Table<MorningSatsangAttendanceRow, [
        { foreignKeyName: 'morning_satsang_attendance_member_id_fkey'; columns: ['member_id']; referencedRelation: 'sevadal_members'; referencedColumns: ['id'] },
        { foreignKeyName: 'morning_satsang_attendance_event_id_fkey'; columns: ['event_id']; referencedRelation: 'events'; referencedColumns: ['event_id'] }
      ]>
      schema_version: Table<SchemaVersionRow>
    }
    Views: {
      all_attendance: {
        Row: {
          type: string
          member_id: string
          attendance_date: string
          attendance_status: string
          event_id: string
        }
        Relationships: []
      }
      // defined in schema.sql §8.1 (was missing from the live DB entirely)
      // member_name is a compat alias of full_name (AttendanceReport.vue cast)
      sevadal_attendance_view: {
        Row: {
          event_id: string
          member_id: string
          full_name: string
          member_name: string
          gender: string
          zone: string
          kshetra: string
          unit: string
          event_name: string
          event_date: string
          status: string
          attendance_time: string
          notes: string
        }
        Relationships: []
      }
    }
  Functions: {
    // ── Role-matrix helpers (schema.sql §10.0) ──
      is_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_sevadal_adhikari: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_moderator: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      can_manage_core: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      can_mark_attendance: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }

    // ── Trigger-side helpers (RPC-exposed but not called from the client) ──
      update_updated_at_column: {
        Args: Record<PropertyKey, never>
        Returns: unknown
      }
      handle_new_user: {
        Args: Record<PropertyKey, never>
        Returns: unknown
      }
      sync_member_data_to_card: {
        Args: Record<PropertyKey, never>
        Returns: unknown
      }
      validate_id_card_issuance: {
        Args: Record<PropertyKey, never>
        Returns: unknown
      }
      validate_id_card_collection: {
        Args: Record<PropertyKey, never>
        Returns: unknown
      }
      validate_id_card_status_transition: {
        Args: Record<PropertyKey, never>
        Returns: unknown
      }
      create_id_card_transaction: {
        Args: Record<PropertyKey, never>
        Returns: unknown
      }
      handle_reissue_logic: {
        Args: Record<PropertyKey, never>
        Returns: unknown
      }
      set_morning_satsang_attendance_metadata: {
        Args: Record<PropertyKey, never>
        Returns: unknown
      }

    // ── Client-facing RPCs ──
      get_event_attendance: {
        Args: { p_event_id: string; p_gender?: string | null }
        Returns: {
          member_id: string
          full_name: string
          gender: string
          designation: string
          group_local: string
          attendance_status: string
          attendance_time: string | null
          attendance_date: string | null
          id: string
          marked_by: string
          updated_by: string
          event_id: string
          remarks: string
        }[]
      }
      get_event_attendance_simple: {
        Args: { p_event_id: string; p_gender?: string | null }
        Returns: {
          member_id: string
          full_name: string
          gender: string
          designation: string
          group_local: string
          unit_id: string
          unit_name: string
          unit_number: number
          status: string
          attendance_time: string | null
          id: string
          marked_by: string
          updated_by: string
          remarks: string
        }[]
      }
      get_event_attendance_with_units: {
        Args: { p_event_id: string; p_gender_filter?: string | null }
        Returns: {
          member_id: string
          full_name: string
          gender: string
          designation: string
          group_local: string
          unit_name: string
          unit_id: string
          attendance_status: string
          attendance_time: string | null
          attendance_date: string | null
          attendance_id: string
          marked_by: string
          updated_by: string
          event_id: string
          remarks: string
        }[]
      }
      get_event_attendance_data: {
        Args: { p_event_id: string; p_gender_filter?: string | null }
        Returns: EventAttendanceDataResult
      }
      get_attendance_report: {
        Args: {
          p_start_date: string
          p_end_date: string
          p_limit?: number
          p_offset?: number
        }
        Returns: AttendanceReportResult
      }
      get_dashboard_stats: {
        Args: Record<never, never>
        Returns: DashboardStatsResult
      }
      list_attendance_records: {
        Args: {
          p_date_filter?: string | null
          p_status_filter?: string | null
          p_gender_filter?: string | null
          p_sort_column?: string | null
          p_limit?: number
          p_offset?: number
        }
        Returns: {
          event_id: string
          event_name: string
          full_name: string
          gender: string
          status: string
          event_date: string
          attendance_time: string | null
        }[]
      }
      list_events_enriched: {
        Args: {
          p_search?: string | null
          p_category_filter?: string | null
          p_limit?: number
          p_offset?: number
        }
        Returns: {
          event_id: string
          event_name: string
          event_date: string
          location: string
          category: string
          participation_gender: string
          total_attendance: number
          present_count: number
          absent_count: number
          attendance_rate: number
          created_by: string
          created_at: string
          updated_at: string
          remarks: string
        }[]
      }
      reissue_collected_card: {
        Args: {
          p_card_id: string
          p_new_issue_date?: string
          p_new_expiry_date?: string | null
          p_notes?: string | null
          p_issued_by?: string | null
        }
        Returns: {
          success: boolean
          message: string
          card_data: IdCardRow
        }[]
      }
      // ⚠ exists only in the live DB (see NEEDS-VALIDATION.md §3)
      upsert_attendance_record: {
        Args: {
          p_member_id: string
          p_event_id: string
          p_attendance_status?: string
          p_attendance_time?: string | null
          p_attendance_date?: string
          p_remarks?: string | null
          p_check_in_method?: string | null
          p_qr_scanned_at?: string | null
          p_marked_by?: string | null
          p_updated_by?: string | null
        }
        Returns: {
          success: boolean
          message: string
          record_id: string
          action: string
        }[]
      }
      morning_satsang_can_assign: {
        Args: Record<never, never>
        Returns: boolean
      }
      morning_satsang_can_mark: {
        Args: Record<never, never>
        Returns: boolean
      }
      list_morning_members_for_assignment: {
        Args: { p_gender?: string | null; p_group_local?: string | null }
        Returns: {
          member_id: string
          full_name: string
          gender: string
          group_local: string
          last_duty_date: string | null
        }[]
      }
      assign_morning_vardi: {
        Args: { p_date: string; p_event_id: string; p_limit?: number }
        Returns: Json
      }
      assign_morning_duty_selected: {
        Args: { p_date: string; p_event_id: string; p_member_ids: string[] }
        Returns: Json
      }
      get_morning_marking_roster: {
        Args: { p_duty_date: string; p_event_id: string }
        Returns: {
          member_id: string
          full_name: string
          gender: string
          group_local: string
          attendance_status: string
          attendance_time: string | null
        }[]
      }
      mark_morning_attendance: {
        Args: { p_payload: Json }
        Returns: Json
      }
      get_monthly_morning_report: {
        Args: { p_month: string }
        Returns: {
          member_id: string
          full_name: string
          gender: string
          total_duty: number
          present_count: number
          absent_count: number
          attendance_percentage: number | null
        }[]
      }
      get_member_morning_detail: {
        Args: { p_member_id: string; p_month: string }
        Returns: {
          duty_date: string
          day_of_week: string
          status: string
          remarks: string
          event_name: string
        }[]
      }
      get_monthly_morning_summary_stats: {
        Args: { p_month: string }
        Returns: {
          total_members: number | null
          total_duties: number | null
          avg_attendance: number | null
          perfect_attendance_count: number | null
        }[]
      }
    }
    Enums: Record<never, never>
    CompositeTypes: Record<never, never>
  }
}
