-- Fix for get_event_attendance_simple function
-- This fixes missing fields and adds proper status filtering

-- Drop the existing function
DROP FUNCTION IF EXISTS public.get_event_attendance_simple(UUID, TEXT);

-- Create the enhanced function with all required fields
CREATE OR REPLACE FUNCTION public.get_event_attendance_simple(
  p_event_id UUID,
  p_gender TEXT DEFAULT NULL
)
RETURNS TABLE (
  member_id UUID,
  full_name TEXT,
  gender TEXT,
  designation TEXT,
  group_local TEXT,
  unit_id UUID,
  unit_name TEXT,
  unit_number INTEGER,
  status TEXT,
  attendance_time TEXT,
  id UUID,
  marked_by UUID,
  updated_by UUID,
  remarks TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    sm.id::UUID as member_id,
    sm.full_name::TEXT,
    sm.gender::TEXT,
    COALESCE(sm.designation, '')::TEXT as designation,
    COALESCE(sm.group_local, '')::TEXT as group_local,
    sm.unit_id::UUID as unit_id,
    COALESCE(u.name, '')::TEXT as unit_name,
    COALESCE(u.number, 0)::INTEGER as unit_number,
    COALESCE(sa.attendance_status, 'Absent')::TEXT as status,
    CASE 
      WHEN sa.attendance_time IS NOT NULL THEN TO_CHAR(sa.attendance_time, 'HH24:MI')
      ELSE NULL
    END::TEXT as attendance_time,
    sa.id::UUID as id,
    sa.marked_by::UUID as marked_by,
    sa.updated_by::UUID as updated_by,
    COALESCE(sa.remarks, '')::TEXT as remarks
  FROM sevadal_members sm
  LEFT JOIN sevadal_attendance sa ON sm.id = sa.member_id AND sa.event_id = p_event_id
  LEFT JOIN units u ON sm.unit_id = u.id
  WHERE 
    sm.status = 'Active'
    AND (p_gender IS NULL OR LOWER(sm.gender) = LOWER(p_gender))
  ORDER BY u.number, sm.full_name;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.get_event_attendance_simple(UUID, TEXT) TO authenticated, anon;

-- Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
