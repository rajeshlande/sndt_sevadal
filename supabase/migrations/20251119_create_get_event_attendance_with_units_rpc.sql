-- Migration: Create RPC function get_event_attendance_with_units
-- Date: 2025-11-19
-- Purpose: Optimize event attendance report by aggregating data server-side with unit statistics
--          Replaces fetching ALL active members and ALL attendance records separately

-- Drop existing function if it exists
DROP FUNCTION IF EXISTS get_event_attendance_with_units(UUID, TEXT);

-- Enhanced function with unit information and statistics
CREATE OR REPLACE FUNCTION get_event_attendance_with_units(
  p_event_id UUID,
  p_gender TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result JSONB;
  v_event_info JSONB;
BEGIN
  -- Get event information
  SELECT jsonb_build_object(
    'event_id', e.event_id,
    'event_name', e.event_name,
    'event_date', e.event_date,
    'location', e.location,
    'category', e.category
  ) INTO v_event_info
  FROM events e
  WHERE e.event_id = p_event_id;

  -- Build comprehensive result
  SELECT jsonb_build_object(
    'event', v_event_info,
    'summary', (
      SELECT jsonb_build_object(
        'total_members', COUNT(DISTINCT sm.id),
        'present_count', COUNT(DISTINCT CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN sm.id END),
        'absent_count', COUNT(DISTINCT CASE WHEN sa.attendance_status = 'Absent' OR sa.attendance_status IS NULL THEN sm.id END),
        'male_present', COUNT(DISTINCT CASE WHEN sm.gender = 'male' AND sa.attendance_status IN ('Present', 'Present on Vardi') THEN sm.id END),
        'female_present', COUNT(DISTINCT CASE WHEN sm.gender = 'female' AND sa.attendance_status IN ('Present', 'Present on Vardi') THEN sm.id END),
        'attendance_rate', CASE 
          WHEN COUNT(DISTINCT sm.id) > 0 THEN
            ROUND((COUNT(DISTINCT CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN sm.id END)::NUMERIC / COUNT(DISTINCT sm.id)) * 100, 2)
          ELSE 0
        END
      )
      FROM sevadal_members sm
      LEFT JOIN sevadal_attendance sa 
        ON sa.member_id = sm.id 
        AND sa.event_id = p_event_id
      WHERE sm.status = 'Active'
        AND (p_gender IS NULL OR sm.gender = p_gender)
    ),
    'unit_statistics', (
      SELECT jsonb_agg(
        jsonb_build_object(
          'unit_id', u.id,
          'unit_number', u.number,
          'unit_name', u.name,
          'total_members', COUNT(DISTINCT sm.id),
          'present_members', COUNT(DISTINCT CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN sm.id END),
          'male_present', COUNT(DISTINCT CASE WHEN sm.gender = 'male' AND sa.attendance_status IN ('Present', 'Present on Vardi') THEN sm.id END),
          'female_present', COUNT(DISTINCT CASE WHEN sm.gender = 'female' AND sa.attendance_status IN ('Present', 'Present on Vardi') THEN sm.id END),
          'attendance_rate', CASE 
            WHEN COUNT(DISTINCT sm.id) > 0 THEN
              ROUND((COUNT(DISTINCT CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN sm.id END)::NUMERIC / COUNT(DISTINCT sm.id)) * 100, 2)
            ELSE 0
          END
        )
        ORDER BY u.number
      )
      FROM units u
      LEFT JOIN sevadal_members sm ON sm.unit_id = u.id AND sm.status = 'Active'
      LEFT JOIN sevadal_attendance sa 
        ON sa.member_id = sm.id 
        AND sa.event_id = p_event_id
      WHERE (p_gender IS NULL OR sm.gender = p_gender OR sm.gender IS NULL)
      GROUP BY u.id, u.number, u.name
      HAVING COUNT(DISTINCT sm.id) > 0
    ),
    'member_attendance', (
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', sm.id,
          'member_id', sm.id,
          'full_name', sm.full_name,
          'gender', sm.gender,
          'unit_id', sm.unit_id,
          'unit_number', COALESCE(u.number, 0),
          'unit_name', COALESCE(u.name, 'Unknown'),
          'attendance_status', COALESCE(sa.attendance_status, 'Absent'),
          'attendance_time', sa.attendance_time,
          'remarks', sa.remarks
        )
        ORDER BY COALESCE(u.number, 999999), sm.full_name
      )
      FROM sevadal_members sm
      LEFT JOIN units u ON u.id = sm.unit_id
      LEFT JOIN sevadal_attendance sa 
        ON sa.member_id = sm.id 
        AND sa.event_id = p_event_id
      WHERE sm.status = 'Active'
        AND (p_gender IS NULL OR sm.gender = p_gender)
      ORDER BY COALESCE(u.number, 999999) NULLS LAST, sm.full_name
    )
  ) INTO v_result;
  
  RETURN v_result;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION get_event_attendance_with_units(UUID, TEXT) TO authenticated;

-- Add comment
COMMENT ON FUNCTION get_event_attendance_with_units(UUID, TEXT) IS 
'Returns comprehensive event attendance data including unit statistics and member details.
Performs all aggregations server-side including unit-wise calculations.
Includes event info, summary statistics, unit breakdown, and complete member attendance list.
Optional gender filter for gender-specific reports.';

