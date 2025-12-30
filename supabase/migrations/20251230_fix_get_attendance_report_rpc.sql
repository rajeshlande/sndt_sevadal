-- Migration: Fix get_attendance_report RPC function
-- Date: 2025-12-30
-- Purpose: Fix nested aggregate functions in member statistics
-- Issue: aggregate function calls cannot be nested

-- Drop existing function if it exists
DROP FUNCTION IF EXISTS get_attendance_report(DATE, DATE, INTEGER, INTEGER);

-- Fixed function using CTE approach to avoid nested aggregations
CREATE OR REPLACE FUNCTION get_attendance_report(
  p_start_date DATE,
  p_end_date DATE,
  p_limit INTEGER DEFAULT 1000,
  p_offset INTEGER DEFAULT 0
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result JSONB;
  v_total_members INTEGER;
  v_total_events INTEGER;
BEGIN
  -- Get summary statistics
  SELECT
    COUNT(DISTINCT e.event_id)::INTEGER,
    COUNT(DISTINCT sm.id)::INTEGER
  INTO v_total_events, v_total_members
  FROM events e
  CROSS JOIN sevadal_members sm
  WHERE e.event_date BETWEEN p_start_date AND p_end_date
    AND sm.status = 'Active';

  -- Use CTEs to avoid nested aggregations
  WITH event_list AS (
    SELECT
      e.event_id,
      e.event_name,
      e.event_date,
      e.location,
      COUNT(DISTINCT sa.member_id) as total_attendance,
      COUNT(DISTINCT CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN sa.member_id END) as present_count,
      COUNT(DISTINCT CASE WHEN sa.attendance_status = 'Absent' THEN sa.member_id END) as absent_count
    FROM events e
    LEFT JOIN sevadal_attendance sa ON sa.event_id = e.event_id
    WHERE e.event_date BETWEEN p_start_date AND p_end_date
    GROUP BY e.event_id, e.event_name, e.event_date, e.location
  ),
  member_base AS (
    SELECT
      sm.id,
      sm.full_name,
      sm.gender,
      sm.designation,
      sm.group_local,
      sm.date_of_admission,
      sm.date_of_belt_badges,
      sm.date_of_enrollment,
      COUNT(CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN 1 END) as present_count,
      COUNT(CASE WHEN sa.attendance_status = 'Present on Vardi' THEN 1 END) as present_on_vardi_count,
      COUNT(CASE WHEN sa.attendance_status = 'Absent' THEN 1 END) as absent_count
    FROM sevadal_members sm
    LEFT JOIN sevadal_attendance sa
      ON sa.member_id = sm.id
      AND sa.attendance_date BETWEEN p_start_date AND p_end_date
    WHERE sm.status = 'Active'
    GROUP BY sm.id, sm.full_name, sm.gender, sm.designation, sm.group_local,
             sm.date_of_admission, sm.date_of_belt_badges, sm.date_of_enrollment
  ),
  member_with_details AS (
    SELECT
      mb.*,
      ROUND(
        CASE
          WHEN v_total_events > 0 THEN
            (mb.present_count::NUMERIC / v_total_events) * 100
          ELSE 0
        END, 2
      ) as attendance_percentage,
      (
        SELECT jsonb_agg(
          jsonb_build_object(
            'event_id', e.event_id,
            'event_name', e.event_name,
            'event_date', e.event_date,
            'attendance_status', COALESCE(sa.attendance_status, 'Absent'),
            'attendance_time', sa.attendance_time,
            'remarks', sa.remarks
          )
          ORDER BY e.event_date DESC
        )
        FROM events e
        LEFT JOIN sevadal_attendance sa
          ON sa.event_id = e.event_id
          AND sa.member_id = mb.id
        WHERE e.event_date BETWEEN p_start_date AND p_end_date
      ) as attendance_details
    FROM member_base mb
    ORDER BY mb.full_name
    LIMIT p_limit
    OFFSET p_offset
  )
  SELECT jsonb_build_object(
    'summary', jsonb_build_object(
      'total_events', v_total_events,
      'total_members', v_total_members,
      'date_range', jsonb_build_object(
        'start', p_start_date,
        'end', p_end_date
      )
    ),
    'events', (
      SELECT jsonb_agg(
        jsonb_build_object(
          'event_id', event_id,
          'event_name', event_name,
          'event_date', event_date,
          'location', location,
          'total_attendance', total_attendance,
          'present_count', present_count,
          'absent_count', absent_count
        )
        ORDER BY event_date DESC
      )
      FROM event_list
    ),
    'member_stats', (
      SELECT jsonb_agg(
        jsonb_build_object(
          'member_id', id,
          'full_name', full_name,
          'gender', gender,
          'designation', designation,
          'group_local', group_local,
          'date_of_admission', date_of_admission,
          'date_of_belt_badges', date_of_belt_badges,
          'date_of_enrollment', date_of_enrollment,
          'present_count', present_count,
          'present_on_vardi_count', present_on_vardi_count,
          'absent_count', absent_count,
          'total_events', v_total_events,
          'attendance_percentage', attendance_percentage,
          'attendance_details', attendance_details
        )
      )
      FROM member_with_details
    ),
    'pagination', jsonb_build_object(
      'limit', p_limit,
      'offset', p_offset,
      'total_members', v_total_members
    )
  ) INTO v_result;

  RETURN v_result;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION get_attendance_report(DATE, DATE, INTEGER, INTEGER) TO authenticated;

-- Add comment
COMMENT ON FUNCTION get_attendance_report(DATE, DATE, INTEGER, INTEGER) IS
'Returns aggregated attendance report data for a date range.
Uses CTE approach to avoid nested aggregate functions.
Returns summary, events list, and paginated member statistics with attendance details.
Use pagination parameters (p_limit, p_offset) for large member lists.';
