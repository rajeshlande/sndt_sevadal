-- Final fix for unit statistics accuracy
-- This migration uses a cleaner approach for unit statistics

-- Drop and recreate main function with cleaner unit statistics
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
  
  -- Get summary statistics
  SELECT json_build_object(
    'total_members', COUNT(DISTINCT sm.id),
    'present_count', COUNT(DISTINCT CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN sm.id END),
    'absent_count', COUNT(DISTINCT CASE WHEN COALESCE(sa.attendance_status, 'Absent') = 'Absent' THEN sm.id END),
    'male_present', COUNT(DISTINCT CASE WHEN sm.gender = 'male' AND sa.attendance_status IN ('Present', 'Present on Vardi') THEN sm.id END),
    'female_present', COUNT(DISTINCT CASE WHEN sm.gender = 'female' AND sa.attendance_status IN ('Present', 'Present on Vardi') THEN sm.id END),
    'attendance_rate', CASE 
      WHEN COUNT(DISTINCT sm.id) > 0 THEN 
        ROUND((COUNT(DISTINCT CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN sm.id END)::NUMERIC / COUNT(DISTINCT sm.id)) * 100, 2)
      ELSE 0
    END
  ) INTO summary_info
  FROM sevadal_members sm
  LEFT JOIN sevadal_attendance sa ON sm.id = sa.member_id AND sa.event_id = p_event_id
  WHERE sm.status = 'Active'
    AND (p_gender_filter IS NULL OR sm.gender = p_gender_filter);
  
  -- Get unit statistics using a simpler approach
  SELECT COALESCE(json_agg(json_build_object(
    'unit_id', u.id::TEXT,
    'unit_number', u.number,
    'unit_name', u.name,
    'total_members', unit_member_counts.total_count,
    'present_members', unit_present_counts.present_count,
    'male_present', unit_present_counts.male_count,
    'female_present', unit_present_counts.female_count,
    'attendance_rate', CASE 
      WHEN unit_member_counts.total_count > 0 THEN 
        ROUND((unit_present_counts.present_count::NUMERIC / unit_member_counts.total_count) * 100, 2)
      ELSE 0
    END
  )), '[]'::JSON) INTO unit_stats
  FROM units u
  LEFT JOIN (
    SELECT 
      u.id as unit_id,
      COUNT(DISTINCT sm.id) as total_count
    FROM units u
    LEFT JOIN sevadal_members sm ON u.id = sm.unit_id AND sm.status = 'Active'
    WHERE u.id IS NOT NULL
      AND (p_gender_filter IS NULL OR sm.gender = p_gender_filter OR sm.gender IS NULL)
    GROUP BY u.id
  ) unit_member_counts ON u.id = unit_member_counts.unit_id
  LEFT JOIN (
    SELECT 
      u.id as unit_id,
      COUNT(DISTINCT sm.id) as present_count,
      COUNT(DISTINCT CASE WHEN sm.gender = 'male' THEN sm.id END) as male_count,
      COUNT(DISTINCT CASE WHEN sm.gender = 'female' THEN sm.id END) as female_count
    FROM units u
    LEFT JOIN sevadal_members sm ON u.id = sm.unit_id AND sm.status = 'Active'
    LEFT JOIN sevadal_attendance sa ON sm.id = sa.member_id AND sa.event_id = p_event_id AND sa.attendance_status IN ('Present', 'Present on Vardi')
    WHERE u.id IS NOT NULL
      AND (p_gender_filter IS NULL OR sm.gender = p_gender_filter OR sm.gender IS NULL)
    GROUP BY u.id
  ) unit_present_counts ON u.id = unit_present_counts.unit_id
  WHERE u.id IS NOT NULL
  ORDER BY u.number;
  
  -- Get member attendance details with proper ordering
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
  ) ORDER BY u.number, sm.full_name), '[]'::JSON) INTO member_attendance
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
