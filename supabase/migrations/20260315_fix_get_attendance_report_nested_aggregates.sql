-- Fix for nested aggregate function error in get_attendance_report
-- This migration fixes the aggregate function nesting issue by restructuring the query

-- Drop and recreate the function with fixed aggregation
DROP FUNCTION IF EXISTS public.get_attendance_report(DATE, DATE, INTEGER, INTEGER);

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

  -- Build comprehensive result with aggregated data
  -- Use CTEs to avoid nested aggregates
  WITH event_stats AS (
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
  member_attendance_counts AS (
    SELECT 
      sm.id as member_id,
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
  member_attendance_details AS (
    SELECT 
      mac.member_id,
      jsonb_agg(
        jsonb_build_object(
          'event_id', e.event_id,
          'event_name', e.event_name,
          'event_date', e.event_date,
          'attendance_status', COALESCE(sa.attendance_status, 'Absent'),
          'attendance_time', sa.attendance_time,
          'remarks', sa.remarks
        )
        ORDER BY e.event_date DESC
      ) as attendance_details
    FROM member_attendance_counts mac
    CROSS JOIN events e
    LEFT JOIN sevadal_attendance sa 
      ON sa.event_id = e.event_id 
      AND sa.member_id = mac.member_id
    WHERE e.event_date BETWEEN p_start_date AND p_end_date
    GROUP BY mac.member_id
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
      FROM event_stats
    ),
    'member_stats', (
      SELECT jsonb_agg(
        jsonb_build_object(
          'member_id', mac.member_id,
          'full_name', mac.full_name,
          'gender', mac.gender,
          'designation', mac.designation,
          'group_local', mac.group_local,
          'date_of_admission', mac.date_of_admission,
          'date_of_belt_badges', mac.date_of_belt_badges,
          'date_of_enrollment', mac.date_of_enrollment,
          'present_count', mac.present_count,
          'present_on_vardi_count', mac.present_on_vardi_count,
          'absent_count', mac.absent_count,
          'total_events', v_total_events,
          'attendance_percentage', CASE 
            WHEN v_total_events > 0 THEN 
              ROUND((mac.present_count::NUMERIC / v_total_events) * 100, 2)
            ELSE 0
          END,
          'attendance_details', COALESCE(mad.attendance_details, '[]'::jsonb)
        )
      )
      FROM (
        SELECT 
          mac.member_id,
          mac.full_name,
          mac.gender,
          mac.designation,
          mac.group_local,
          mac.date_of_admission,
          mac.date_of_belt_badges,
          mac.date_of_enrollment,
          mac.present_count,
          mac.present_on_vardi_count,
          mac.absent_count
        FROM member_attendance_counts mac
        ORDER BY mac.full_name
        LIMIT p_limit
        OFFSET p_offset
      ) mac
      LEFT JOIN member_attendance_details mad ON mac.member_id = mad.member_id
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

-- Reload PostgREST schema cache to recognize the fixed function
NOTIFY pgrst, 'reload schema';
