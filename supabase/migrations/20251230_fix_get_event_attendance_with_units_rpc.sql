-- Direct SQL to fix the function - Run this in Supabase SQL Editor
-- Migration: Fix get_event_attendance_with_units RPC function
-- Date: 2025-12-30
-- Purpose: Complete rewrite to avoid all GROUP BY and nested aggregate issues

-- Drop existing function if it exists
DROP FUNCTION IF EXISTS get_event_attendance_with_units(UUID, TEXT);

-- Completely rewritten function using CTE approach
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

  -- Use CTEs to avoid complex nested aggregations
  WITH member_stats AS (
    SELECT
      sm.id,
      sm.full_name,
      sm.gender,
      sm.unit_id,
      u.number as unit_number,
      u.name as unit_name,
      COALESCE(sa.attendance_status, 'Absent') as attendance_status,
      sa.attendance_time,
      sa.remarks
    FROM sevadal_members sm
    LEFT JOIN units u ON u.id = sm.unit_id
    LEFT JOIN sevadal_attendance sa ON sa.member_id = sm.id AND sa.event_id = p_event_id
    WHERE sm.status = 'Active'
      AND (p_gender IS NULL OR sm.gender = p_gender)
  ),
  unit_summary AS (
    SELECT
      unit_id,
      unit_number,
      unit_name,
      COUNT(*) as total_members,
      COUNT(*) FILTER (WHERE attendance_status IN ('Present', 'Present on Vardi')) as present_members,
      COUNT(*) FILTER (WHERE gender = 'male' AND attendance_status IN ('Present', 'Present on Vardi')) as male_present,
      COUNT(*) FILTER (WHERE gender = 'female' AND attendance_status IN ('Present', 'Present on Vardi')) as female_present,
      ROUND(
        CASE
          WHEN COUNT(*) > 0 THEN
            (COUNT(*) FILTER (WHERE attendance_status IN ('Present', 'Present on Vardi'))::NUMERIC / COUNT(*)) * 100
          ELSE 0
        END, 2
      ) as attendance_rate
    FROM member_stats
    WHERE unit_id IS NOT NULL
    GROUP BY unit_id, unit_number, unit_name
    HAVING COUNT(*) > 0
    ORDER BY unit_number
  ),
  overall_summary AS (
    SELECT
      COUNT(*) as total_members,
      COUNT(*) FILTER (WHERE attendance_status IN ('Present', 'Present on Vardi')) as present_count,
      COUNT(*) FILTER (WHERE attendance_status = 'Absent' OR attendance_status IS NULL) as absent_count,
      COUNT(*) FILTER (WHERE gender = 'male' AND attendance_status IN ('Present', 'Present on Vardi')) as male_present,
      COUNT(*) FILTER (WHERE gender = 'female' AND attendance_status IN ('Present', 'Present on Vardi')) as female_present,
      ROUND(
        CASE
          WHEN COUNT(*) > 0 THEN
            (COUNT(*) FILTER (WHERE attendance_status IN ('Present', 'Present on Vardi'))::NUMERIC / COUNT(*)) * 100
          ELSE 0
        END, 2
      ) as attendance_rate
    FROM member_stats
  )
  SELECT jsonb_build_object(
    'event', v_event_info,
    'summary', (
      SELECT jsonb_build_object(
        'total_members', total_members,
        'present_count', present_count,
        'absent_count', absent_count,
        'male_present', male_present,
        'female_present', female_present,
        'attendance_rate', attendance_rate
      )
      FROM overall_summary
    ),
    'unit_statistics', (
      SELECT jsonb_agg(
        jsonb_build_object(
          'unit_id', unit_id,
          'unit_number', unit_number,
          'unit_name', unit_name,
          'total_members', total_members,
          'present_members', present_members,
          'male_present', male_present,
          'female_present', female_present,
          'attendance_rate', attendance_rate
        )
      )
      FROM unit_summary
    ),
    'member_attendance', (
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', id,
          'member_id', id,
          'full_name', full_name,
          'gender', gender,
          'unit_id', unit_id,
          'unit_number', COALESCE(unit_number, 0),
          'unit_name', COALESCE(unit_name, 'Unknown'),
          'attendance_status', attendance_status,
          'attendance_time', attendance_time,
          'remarks', remarks
        )
        ORDER BY COALESCE(unit_number, 999999), full_name
      )
      FROM member_stats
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
Uses CTE approach to avoid GROUP BY and nested aggregate issues.
Includes event info, summary statistics, unit breakdown, and complete member attendance list.
Optional gender filter for gender-specific reports.';
