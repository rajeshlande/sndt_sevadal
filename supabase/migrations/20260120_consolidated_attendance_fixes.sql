-- Consolidated migration for Event Attendance Report fixes
-- This migration consolidates all necessary fixes for the attendance functionality

-- Step 1: Fix attendance status field in get_event_attendance_simple function
DROP FUNCTION IF EXISTS public.get_event_attendance_simple(UUID, TEXT);

CREATE OR REPLACE FUNCTION public.get_event_attendance_simple(
  p_event_id UUID,
  p_gender TEXT DEFAULT NULL
)
RETURNS TABLE (
  member_id UUID,
  full_name TEXT,
  gender TEXT,
  status TEXT,
  attendance_time TEXT,
  unit_number INTEGER,
  unit_name TEXT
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
    COALESCE(sa.attendance_status, 'Absent')::TEXT as status,
    CASE 
      WHEN sa.attendance_time IS NOT NULL THEN TO_CHAR(sa.attendance_time, 'HH24:MI')
      ELSE NULL
    END::TEXT as attendance_time,
    u.number::INTEGER as unit_number,
    u.name::TEXT as unit_name
  FROM sevadal_members sm
  LEFT JOIN sevadal_attendance sa ON sm.id = sa.member_id AND sa.event_id = p_event_id
  LEFT JOIN units u ON sm.unit_id = u.id
  WHERE 
    (p_gender IS NULL OR sm.gender = p_gender)
  ORDER BY sm.full_name;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_event_attendance_simple(UUID, TEXT) TO authenticated, anon;

-- Step 2: Optimize RLS policies for performance
DROP POLICY IF EXISTS "Attendance: Select access" ON public.sevadal_attendance;
DROP POLICY IF EXISTS "Attendance: Insert access" ON public.sevadal_attendance;
DROP POLICY IF EXISTS "Attendance: Update access" ON public.sevadal_attendance;
DROP POLICY IF EXISTS "Attendance: Delete access" ON public.sevadal_attendance;

CREATE POLICY "Attendance: Select access" ON public.sevadal_attendance
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM users u 
    WHERE u.id = (select auth.uid())
  ));

CREATE POLICY "Attendance: Insert access" ON public.sevadal_attendance
  FOR INSERT WITH CHECK (EXISTS (
    SELECT 1 FROM users u 
    WHERE u.id = (select auth.uid()) 
    AND (u.role IS NOT NULL OR u.role IN ('admin', 'sevadal_adhikari', 'moderator'))
  ));

CREATE POLICY "Attendance: Update access" ON public.sevadal_attendance
  FOR UPDATE USING (EXISTS (
    SELECT 1 FROM users u 
    WHERE u.id = (select auth.uid()) 
    AND u.role IN ('admin', 'sevadal_adhikari')
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM users u 
    WHERE u.id = (select auth.uid()) 
    AND u.role IN ('admin', 'sevadal_adhikari')
  ));

CREATE POLICY "Attendance: Delete access" ON public.sevadal_attendance
  FOR DELETE USING (EXISTS (
    SELECT 1 FROM users u 
    WHERE u.id = (select auth.uid()) 
    AND u.role IN ('admin', 'sevadal_adhikari')
  ));

-- Step 3: Fix function security by adding search_path
DROP FUNCTION IF EXISTS public.list_attendance_records(TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER);
DROP FUNCTION IF EXISTS public.list_events_enriched(TEXT, TEXT, INTEGER, INTEGER);

CREATE OR REPLACE FUNCTION list_attendance_records(
  p_date_filter TEXT DEFAULT NULL,
  p_status_filter TEXT DEFAULT NULL,
  p_gender_filter TEXT DEFAULT NULL,
  p_sort_column TEXT DEFAULT 'event_date',
  p_limit INTEGER DEFAULT 1000,
  p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
  event_id UUID,
  event_name TEXT,
  full_name TEXT,
  gender TEXT,
  status TEXT,
  event_date TEXT,
  attendance_time TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    sa.event_id::UUID,
    e.event_name::TEXT,
    sm.full_name::TEXT,
    sm.gender::TEXT,
    COALESCE(sa.attendance_status, 'Absent')::TEXT AS status,
    TO_CHAR(sa.attendance_date, 'DD Mon YYYY')::TEXT AS event_date,
    CASE 
      WHEN sa.attendance_time IS NOT NULL THEN TO_CHAR(sa.attendance_time, 'HH24:MI')
      ELSE NULL
    END::TEXT AS attendance_time
  FROM sevadal_attendance sa
  INNER JOIN events e ON sa.event_id = e.event_id
  INNER JOIN sevadal_members sm ON sa.member_id = sm.id
  WHERE 
    (p_date_filter IS NULL OR sa.attendance_date::TEXT = p_date_filter)
    AND (p_status_filter IS NULL OR sa.attendance_status = p_status_filter)
    AND (p_gender_filter IS NULL OR sm.gender = p_gender_filter)
  ORDER BY 
    CASE 
      WHEN p_sort_column = 'event_date' THEN sa.attendance_date
      WHEN p_sort_column = 'full_name' THEN sm.full_name
      WHEN p_sort_column = 'event_name' THEN e.event_name
      ELSE sa.attendance_date
    END DESC,
    sm.full_name ASC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$;

CREATE OR REPLACE FUNCTION list_events_enriched(
  p_search TEXT DEFAULT NULL,
  p_category_filter TEXT DEFAULT NULL,
  p_limit INTEGER DEFAULT 50,
  p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
  event_id UUID,
  event_name TEXT,
  event_date DATE,
  location TEXT,
  category TEXT,
  participation_gender TEXT,
  total_attendance INTEGER,
  present_count INTEGER,
  absent_count INTEGER,
  attendance_rate NUMERIC,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE,
  remarks TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    e.event_id,
    e.event_name,
    e.event_date::DATE,
    e.location,
    e.category,
    e.participation_gender,
    COALESCE(COUNT(DISTINCT sa.member_id), 0) AS total_attendance,
    COALESCE(COUNT(DISTINCT CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN sa.member_id END), 0) AS present_count,
    COALESCE(COUNT(DISTINCT CASE WHEN sa.attendance_status = 'Absent' THEN sa.member_id END), 0) AS absent_count,
    CASE 
      WHEN COUNT(DISTINCT sa.member_id) > 0 THEN 
        ROUND((COUNT(DISTINCT CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN sa.member_id END)::NUMERIC / COUNT(DISTINCT sa.member_id)) * 100, 2)
      ELSE 0
    END AS attendance_rate,
    e.created_by,
    e.created_at,
    e.updated_at,
    e.remarks
  FROM events e
  LEFT JOIN sevadal_attendance sa ON sa.event_id = e.event_id
  WHERE 
    (p_search IS NULL OR 
     LOWER(e.event_name) LIKE LOWER('%' || p_search || '%') OR
     LOWER(e.location) LIKE LOWER('%' || p_search || '%') OR
     LOWER(e.remarks) LIKE LOWER('%' || p_search || '%')
    )
    AND (p_category_filter IS NULL OR e.category = p_category_filter)
  GROUP BY 
    e.event_id, e.event_name, e.event_date, e.location, e.category, 
    e.participation_gender, e.created_by, e.created_at, e.updated_at, e.remarks
  ORDER BY e.event_date DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$;

GRANT EXECUTE ON FUNCTION list_attendance_records(TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION list_events_enriched(TEXT, TEXT, INTEGER, INTEGER) TO authenticated, anon;

-- Step 4: Create main event attendance report function using correct units table structure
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
  
  -- Get unit statistics using correct units table columns
  SELECT COALESCE(json_agg(json_build_object(
    'unit_id', u.id::TEXT,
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
  ), '[]'::JSON) INTO unit_stats
  FROM units u
  LEFT JOIN sevadal_members sm ON u.id = sm.unit_id AND sm.status = 'Active'
  LEFT JOIN sevadal_attendance sa ON sm.id = sa.member_id AND sa.event_id = p_event_id
  WHERE u.id IS NOT NULL
    AND (p_gender_filter IS NULL OR sm.gender = p_gender_filter OR sm.gender IS NULL)
  GROUP BY u.id, u.number, u.name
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
  ), '[]'::JSON) INTO member_attendance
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

-- Step 5: Reload PostgREST schema cache to recognize new functions
NOTIFY pgrst, 'reload schema';
