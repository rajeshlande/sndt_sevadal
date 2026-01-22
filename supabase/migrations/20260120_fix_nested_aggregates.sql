-- Fix for nested aggregate function error
-- This migration fixes the aggregate function nesting issue in get_event_attendance_data function

-- Drop and recreate main function with fixed aggregation
DROP FUNCTION IF EXISTS public.get_event_attendance_data(UUID, TEXT);

CREATE OR REPLACE FUNCTION public.get_event_attendance_data(
  p_event_id UUID,
  p_gender_filter TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  event_info JSON;
  summary_info JSON;
  unit_stats JSON;
  member_attendance JSON;
  result JSON;
BEGIN
  -- Get event information
  SELECT json_build_object(
    'event_id', e.event_id::TEXT,
    'event_name', e.event_name,
    'event_date', e.event_date::TEXT,
    'location', e.location,
    'category', e.category
  ) INTO event_info
  FROM events e
  WHERE e.event_id = p_event_id;
  
  -- Get summary statistics using subqueries to avoid nested aggregates
  SELECT json_build_object(
    'total_members', (SELECT COUNT(DISTINCT sm.id) FROM sevadal_members sm LEFT JOIN sevadal_attendance sa ON sm.id = sa.member_id AND sa.event_id = p_event_id WHERE sm.status = 'Active' AND (p_gender_filter IS NULL OR sm.gender = p_gender_filter)),
    'present_count', (SELECT COUNT(DISTINCT sm.id) FROM sevadal_members sm LEFT JOIN sevadal_attendance sa ON sm.id = sa.member_id AND sa.event_id = p_event_id WHERE sm.status = 'Active' AND sa.attendance_status IN ('Present', 'Present on Vardi') AND (p_gender_filter IS NULL OR sm.gender = p_gender_filter)),
    'absent_count', (SELECT COUNT(DISTINCT sm.id) FROM sevadal_members sm LEFT JOIN sevadal_attendance sa ON sm.id = sa.member_id AND sa.event_id = p_event_id WHERE sm.status = 'Active' AND COALESCE(sa.attendance_status, 'Absent') = 'Absent' AND (p_gender_filter IS NULL OR sm.gender = p_gender_filter)),
    'male_present', (SELECT COUNT(DISTINCT sm.id) FROM sevadal_members sm LEFT JOIN sevadal_attendance sa ON sm.id = sa.member_id AND sa.event_id = p_event_id WHERE sm.status = 'Active' AND sm.gender = 'male' AND sa.attendance_status IN ('Present', 'Present on Vardi') AND (p_gender_filter IS NULL OR sm.gender = p_gender_filter)),
    'female_present', (SELECT COUNT(DISTINCT sm.id) FROM sevadal_members sm LEFT JOIN sevadal_attendance sa ON sm.id = sa.member_id AND sa.event_id = p_event_id WHERE sm.status = 'Active' AND sm.gender = 'female' AND sa.attendance_status IN ('Present', 'Present on Vardi') AND (p_gender_filter IS NULL OR sm.gender = p_gender_filter)),
    'attendance_rate', CASE 
      WHEN (SELECT COUNT(DISTINCT sm.id) FROM sevadal_members sm LEFT JOIN sevadal_attendance sa ON sm.id = sa.member_id AND sa.event_id = p_event_id WHERE sm.status = 'Active' AND (p_gender_filter IS NULL OR sm.gender = p_gender_filter)) > 0 THEN 
        ROUND(((SELECT COUNT(DISTINCT sm.id) FROM sevadal_members sm LEFT JOIN sevadal_attendance sa ON sm.id = sa.member_id AND sa.event_id = p_event_id WHERE sm.status = 'Active' AND sa.attendance_status IN ('Present', 'Present on Vardi') AND (p_gender_filter IS NULL OR sm.gender = p_gender_filter))::NUMERIC / (SELECT COUNT(DISTINCT sm.id) FROM sevadal_members sm LEFT JOIN sevadal_attendance sa ON sm.id = sa.member_id AND sa.event_id = p_event_id WHERE sm.status = 'Active' AND (p_gender_filter IS NULL OR sm.gender = p_gender_filter))) * 100, 2)
      ELSE 0
    END
  ) INTO summary_info;
  
  -- Get unit statistics using subqueries to avoid nested aggregates
  SELECT COALESCE(json_agg(json_build_object(
    'unit_id', u.id::TEXT,
    'unit_number', u.number,
    'unit_name', u.name,
    'total_members', (SELECT COUNT(DISTINCT sm2.id) FROM sevadal_members sm2 WHERE sm2.unit_id = u.id AND sm2.status = 'Active'),
    'present_members', (SELECT COUNT(DISTINCT sm2.id) FROM sevadal_members sm2 LEFT JOIN sevadal_attendance sa2 ON sm2.id = sa2.member_id AND sa2.event_id = p_event_id WHERE sm2.unit_id = u.id AND sm2.status = 'Active' AND sa2.attendance_status IN ('Present', 'Present on Vardi')),
    'male_present', (SELECT COUNT(DISTINCT sm2.id) FROM sevadal_members sm2 LEFT JOIN sevadal_attendance sa2 ON sm2.id = sa2.member_id AND sa2.event_id = p_event_id WHERE sm2.unit_id = u.id AND sm2.status = 'Active' AND sm2.gender = 'male' AND sa2.attendance_status IN ('Present', 'Present on Vardi')),
    'female_present', (SELECT COUNT(DISTINCT sm2.id) FROM sevadal_members sm2 LEFT JOIN sevadal_attendance sa2 ON sm2.id = sa2.member_id AND sa2.event_id = p_event_id WHERE sm2.unit_id = u.id AND sm2.status = 'Active' AND sm2.gender = 'female' AND sa2.attendance_status IN ('Present', 'Present on Vardi')),
    'attendance_rate', CASE 
      WHEN (SELECT COUNT(DISTINCT sm2.id) FROM sevadal_members sm2 WHERE sm2.unit_id = u.id AND sm2.status = 'Active') > 0 THEN 
        ROUND(((SELECT COUNT(DISTINCT sm2.id) FROM sevadal_members sm2 LEFT JOIN sevadal_attendance sa2 ON sm2.id = sa2.member_id AND sa2.event_id = p_event_id WHERE sm2.unit_id = u.id AND sm2.status = 'Active' AND sa2.attendance_status IN ('Present', 'Present on Vardi'))::NUMERIC / (SELECT COUNT(DISTINCT sm2.id) FROM sevadal_members sm2 WHERE sm2.unit_id = u.id AND sm2.status = 'Active')) * 100, 2)
      ELSE 0
    END
  )), '[]'::JSON) INTO unit_stats
  FROM units u
  WHERE u.id IS NOT NULL
  ORDER BY u.number;
  
  -- Get member attendance details
  SELECT COALESCE(json_agg(json_build_object(
    'id', COALESCE(sa.id, gen_random_uuid())::TEXT,
    'member_id', sm.id::TEXT,
    'full_name', sm.full_name,
    'gender', sm.gender,
    'designation', COALESCE(sm.designation, ''),
    'group_local', COALESCE(sm.group_local, ''),
    'unit_id', CASE WHEN u.id IS NOT NULL THEN u.id::TEXT ELSE '' END,
    'unit_number', COALESCE(u.number, 0),
    'unit_name', COALESCE(u.name, 'No Unit'),
    'attendance_status', COALESCE(sa.attendance_status, 'Absent'),
    'attendance_time', CASE 
      WHEN sa.attendance_time IS NOT NULL THEN TO_CHAR(sa.attendance_time, 'HH24:MI')
      ELSE NULL
    END
  )), '[]'::JSON) INTO member_attendance
  FROM sevadal_members sm
  LEFT JOIN sevadal_attendance sa ON sm.id = sa.member_id AND sa.event_id = p_event_id
  LEFT JOIN units u ON sm.unit_id = u.id
  WHERE sm.status = 'Active'
    AND (p_gender_filter IS NULL OR sm.gender = p_gender_filter)
  ORDER BY u.number, sm.full_name;
  
  -- Build final result
  SELECT json_build_object(
    'event', event_info,
    'summary', summary_info,
    'unit_statistics', COALESCE(unit_stats, '[]'::JSON),
    'member_attendance', COALESCE(member_attendance, '[]'::JSON)
  ) INTO result;
  
  RETURN result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_event_attendance_data(UUID, TEXT) TO authenticated, anon;

-- Reload PostgREST schema cache to recognize the fixed function
NOTIFY pgrst, 'reload schema';
