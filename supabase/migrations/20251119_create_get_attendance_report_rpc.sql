-- Migration: Create RPC function get_attendance_report
-- Date: 2025-11-19
-- Purpose: Optimize attendance report by aggregating data server-side instead of fetching all records
--          Reduces network overhead and client-side processing

-- Drop existing function if it exists
DROP FUNCTION IF EXISTS get_attendance_report(DATE, DATE, INTEGER, INTEGER);

-- Function to get aggregated attendance report data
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
          'event_id', e.event_id,
          'event_name', e.event_name,
          'event_date', e.event_date,
          'location', e.location,
          'total_attendance', COUNT(DISTINCT sa.member_id),
          'present_count', COUNT(DISTINCT CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN sa.member_id END),
          'absent_count', COUNT(DISTINCT CASE WHEN sa.attendance_status = 'Absent' THEN sa.member_id END)
        )
        ORDER BY e.event_date DESC
      )
      FROM events e
      LEFT JOIN sevadal_attendance sa ON sa.event_id = e.event_id
      WHERE e.event_date BETWEEN p_start_date AND p_end_date
      GROUP BY e.event_id, e.event_name, e.event_date, e.location
    ),
    'member_stats', (
      SELECT jsonb_agg(
        jsonb_build_object(
          'member_id', sm.id,
          'full_name', sm.full_name,
          'gender', sm.gender,
          'designation', sm.designation,
          'group_local', sm.group_local,
          'date_of_admission', sm.date_of_admission,
          'date_of_belt_badges', sm.date_of_belt_badges,
          'date_of_enrollment', sm.date_of_enrollment,
          'present_count', COUNT(CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN 1 END),
          'present_on_vardi_count', COUNT(CASE WHEN sa.attendance_status = 'Present on Vardi' THEN 1 END),
          'absent_count', COUNT(CASE WHEN sa.attendance_status = 'Absent' THEN 1 END),
          'total_events', v_total_events,
          'attendance_percentage', CASE 
            WHEN v_total_events > 0 THEN 
              ROUND((COUNT(CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN 1 END)::NUMERIC / v_total_events) * 100, 2)
            ELSE 0
          END,
          'attendance_details', (
            SELECT jsonb_agg(
              jsonb_build_object(
                'event_id', e2.event_id,
                'event_name', e2.event_name,
                'event_date', e2.event_date,
                'attendance_status', COALESCE(sa2.attendance_status, 'Absent'),
                'attendance_time', sa2.attendance_time,
                'remarks', sa2.remarks
              )
              ORDER BY e2.event_date DESC
            )
            FROM events e2
            LEFT JOIN sevadal_attendance sa2 
              ON sa2.event_id = e2.event_id 
              AND sa2.member_id = sm.id
            WHERE e2.event_date BETWEEN p_start_date AND p_end_date
          )
        )
        ORDER BY sm.full_name
      )
      FROM sevadal_members sm
      LEFT JOIN sevadal_attendance sa 
        ON sa.member_id = sm.id
        AND sa.attendance_date BETWEEN p_start_date AND p_end_date
      WHERE sm.status = 'Active'
      GROUP BY sm.id, sm.full_name, sm.gender, sm.designation, sm.group_local, 
               sm.date_of_admission, sm.date_of_belt_badges, sm.date_of_enrollment
      ORDER BY sm.full_name
      LIMIT p_limit
      OFFSET p_offset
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
Performs all aggregations server-side to minimize data transfer.
Returns summary, events list, and paginated member statistics with attendance details.
Use pagination parameters (p_limit, p_offset) for large member lists.';

