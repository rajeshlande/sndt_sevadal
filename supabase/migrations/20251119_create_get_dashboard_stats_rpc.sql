-- Migration: Create RPC function get_dashboard_stats
-- Date: 2025-11-19
-- Purpose: Aggregate dashboard KPIs in SQL to avoid full-table fetches in the frontend

DROP FUNCTION IF EXISTS public.get_dashboard_stats();

CREATE FUNCTION public.get_dashboard_stats()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_today DATE := CURRENT_DATE;
  v_month_start DATE := DATE_TRUNC('month', v_now)::DATE;
  v_last_month_start DATE := (DATE_TRUNC('month', v_now) - INTERVAL '1 month')::DATE;
  v_total_members INTEGER := 0;
  v_active_members INTEGER := 0;
  v_active_male_members INTEGER := 0;
  v_active_female_members INTEGER := 0;
  v_last_month_members INTEGER := 0;
  v_total_events INTEGER := 0;
  v_events_this_month INTEGER := 0;
  v_upcoming_events INTEGER := 0;
  v_total_attendance INTEGER := 0;
  v_recent_event_id UUID;
  v_recent_event_name TEXT;
  v_recent_event_date DATE;
  v_recent_event_attendance INTEGER := 0;
  v_recent_event_male INTEGER := 0;
  v_recent_event_female INTEGER := 0;
  v_growth_percentage NUMERIC := 0;
  v_attendance_rate NUMERIC := 0;
BEGIN
  -- Member aggregates
  SELECT
    COUNT(*) AS total_members,
    COUNT(*) FILTER (WHERE status = 'Active') AS active_members,
    COUNT(*) FILTER (WHERE status = 'Active' AND gender = 'male') AS active_male_members,
    COUNT(*) FILTER (WHERE status = 'Active' AND gender = 'female') AS active_female_members,
    COUNT(*) FILTER (WHERE created_at <= v_last_month_start) AS last_month_members
  INTO
    v_total_members,
    v_active_members,
    v_active_male_members,
    v_active_female_members,
    v_last_month_members
  FROM sevadal_members;

  -- Event aggregates
  SELECT
    COUNT(*) AS total_events,
    COUNT(*) FILTER (WHERE DATE_TRUNC('month', event_date::timestamptz) = DATE_TRUNC('month', v_now)) AS events_this_month,
    COUNT(*) FILTER (WHERE event_date::date > v_today) AS upcoming_events
  INTO
    v_total_events,
    v_events_this_month,
    v_upcoming_events
  FROM events;

  -- Attendance aggregates
  SELECT COUNT(*) INTO v_total_attendance FROM sevadal_attendance;

  -- Most recent past event
  SELECT
    e.event_id,
    e.event_name,
    e.event_date::date
  INTO
    v_recent_event_id,
    v_recent_event_name,
    v_recent_event_date
  FROM events e
  WHERE e.event_date::date <= v_today
  ORDER BY e.event_date DESC
  LIMIT 1;

  IF v_recent_event_id IS NOT NULL THEN
    SELECT
      COUNT(*) FILTER (WHERE sa.attendance_status IN ('Present', 'Present on Vardi')) AS total_present,
      COUNT(*) FILTER (
        WHERE sa.attendance_status IN ('Present', 'Present on Vardi')
          AND sm.gender = 'male'
      ) AS male_present,
      COUNT(*) FILTER (
        WHERE sa.attendance_status IN ('Present', 'Present on Vardi')
          AND sm.gender = 'female'
      ) AS female_present
    INTO
      v_recent_event_attendance,
      v_recent_event_male,
      v_recent_event_female
    FROM sevadal_attendance sa
    JOIN sevadal_members sm ON sm.id = sa.member_id
    WHERE sa.event_id = v_recent_event_id;
  END IF;

  -- Derived metrics
  IF v_last_month_members > 0 THEN
    v_growth_percentage := ((v_total_members - v_last_month_members)::NUMERIC / v_last_month_members) * 100;
  END IF;

  IF v_total_members > 0 THEN
    v_attendance_rate := (v_recent_event_attendance::NUMERIC / v_total_members) * 100;
  END IF;

  RETURN JSONB_BUILD_OBJECT(
    'totalMembers', v_total_members,
    'activeMembers', v_active_members,
    'activeMaleMembers', v_active_male_members,
    'activeFemaleMembers', v_active_female_members,
    'growthPercentage', ROUND(v_growth_percentage::NUMERIC, 2),
    'totalEvents', v_total_events,
    'eventsThisMonth', v_events_this_month,
    'upcomingEvents', v_upcoming_events,
    'totalAttendance', v_total_attendance,
    'recentEventAttendance', v_recent_event_attendance,
    'recentEventDate', v_recent_event_date,
    'recentEventName', v_recent_event_name,
    'recentEventMaleAttendance', v_recent_event_male,
    'recentEventFemaleAttendance', v_recent_event_female,
    'attendanceRate', ROUND(v_attendance_rate::NUMERIC, 2)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_dashboard_stats() TO authenticated;

COMMENT ON FUNCTION public.get_dashboard_stats() IS
'Returns aggregated dashboard metrics (members, events, attendance) so that the frontend can fetch all KPIs via a single RPC call.';

