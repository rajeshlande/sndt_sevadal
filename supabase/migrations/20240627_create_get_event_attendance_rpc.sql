-- Migration: Create RPC function get_event_attendance
-- Date: 2024-06-27
-- Purpose: Optimize attendance fetching by using SQL LEFT JOIN instead of dual queries + JS join

-- Drop existing function first (required when changing return type)
DROP FUNCTION IF EXISTS get_event_attendance(UUID, TEXT);

-- Function to get event attendance with member details
CREATE FUNCTION get_event_attendance(
  p_event_id UUID,
  p_gender TEXT DEFAULT NULL
)
RETURNS TABLE (
  member_id UUID,
  full_name TEXT,
  gender TEXT,
  designation TEXT,
  group_local TEXT,
  attendance_status TEXT,
  attendance_time TIME,
  attendance_date DATE,
  id UUID,
  marked_by UUID,
  updated_by UUID,
  event_id UUID,
  remarks TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    sm.id AS member_id,
    sm.full_name,
    sm.gender,
    COALESCE(sm.designation, '') AS designation,
    COALESCE(sm.group_local, '') AS group_local,
    COALESCE(sa.attendance_status, 'Absent') AS attendance_status,
    sa.attendance_time,
    sa.attendance_date AS attendance_date,
    sa.id,
    sa.marked_by,
    sa.updated_by,
    sa.event_id,
    sa.remarks
  FROM sevadal_members sm
  LEFT JOIN sevadal_attendance sa 
    ON sm.id = sa.member_id 
    AND sa.event_id = p_event_id
  WHERE sm.status = 'Active'
    AND (p_gender IS NULL OR sm.gender = p_gender)
  ORDER BY sm.full_name;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION get_event_attendance(UUID, TEXT) TO authenticated;

-- Add comment for documentation
COMMENT ON FUNCTION get_event_attendance(UUID, TEXT) IS 
'Returns all active members with their attendance status for a given event. 
Performs LEFT JOIN between sevadal_members and sevadal_attendance tables.
Filters by event_id (required) and optional gender filter.
Returns Absent as default attendance_status if no attendance record exists.';

