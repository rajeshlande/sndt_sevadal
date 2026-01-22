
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
  
  -- Get unit statistics using subqueries - no DISTINCT, no window functions
  SELECT COALESCE(json_agg(json_build_object(
    'unit_id', unit_id::TEXT,
    'unit_number', unit_number,
    'unit_name', unit_name,
    'total_members', total_members,
    'present_members', present_members,
    'male_present', male_present,
    'female_present', female_present,
    'attendance_rate', attendance_rate
  )), '[]'::JSON) INTO unit_stats
  FROM (
    SELECT 
      unit_id,
      unit_number,
      unit_name,
      (SELECT COUNT(*) FROM sevadal_members sm2 WHERE sm2.unit_id = unit_id AND sm2.status = 'Active' AND (p_gender_filter IS NULL OR sm2.gender = p_gender_filter)) as total_members,
      (SELECT COUNT(*) FROM sevadal_members sm2 
       LEFT JOIN sevadal_attendance sa2 ON sm2.id = sa2.member_id AND sa2.event_id = p_event_id
       WHERE sm2.unit_id = unit_id AND sm2.status = 'Active' 
       AND (p_gender_filter IS NULL OR sm2.gender = p_gender_filter)
       AND sa2.attendance_status IN ('Present', 'Present on Vardi')) as present_members,
      (SELECT COUNT(*) FROM sevadal_members sm2 
       LEFT JOIN sevadal_attendance sa2 ON sm2.id = sa2.member_id AND sa2.event_id = p_event_id
       WHERE sm2.unit_id = unit_id AND sm2.status = 'Active' AND sm2.gender = 'male'
       AND (p_gender_filter IS NULL OR sm2.gender = p_gender_filter)
       AND sa2.attendance_status IN ('Present', 'Present on Vardi')) as male_present,
      (SELECT COUNT(*) FROM sevadal_members sm2 
       LEFT JOIN sevadal_attendance sa2 ON sm2.id = sa2.member_id AND sa2.event_id = p_event_id
       WHERE sm2.unit_id = unit_id AND sm2.status = 'Active' AND sm2.gender = 'female'
       AND (p_gender_filter IS NULL OR sm2.gender = p_gender_filter)
       AND sa2.attendance_status IN ('Present', 'Present on Vardi')) as female_present,
      CASE 
        WHEN (SELECT COUNT(*) FROM sevadal_members sm2 WHERE sm2.unit_id = unit_id AND sm2.status = 'Active' AND (p_gender_filter IS NULL OR sm2.gender = p_gender_filter)) > 0 THEN 
          ROUND(
            ((SELECT COUNT(*) FROM sevadal_members sm2 
              LEFT JOIN sevadal_attendance sa2 ON sm2.id = sa2.member_id AND sa2.event_id = p_event_id
              WHERE sm2.unit_id = unit_id AND sm2.status = 'Active' 
              AND (p_gender_filter IS NULL OR sm2.gender = p_gender_filter)
              AND sa2.attendance_status IN ('Present', 'Present on Vardi'))::NUMERIC / 
             (SELECT COUNT(*) FROM sevadal_members sm2 WHERE sm2.unit_id = unit_id AND sm2.status = 'Active' AND (p_gender_filter IS NULL OR sm2.gender = p_gender_filter))) * 100, 2)
        ELSE 0
      END as attendance_rate
    FROM (
      SELECT DISTINCT 
        COALESCE(u.id, sm.unit_id) as unit_id,
        COALESCE(u.number, 0) as unit_number,
        COALESCE(u.name, 'No Unit') as unit_name
      FROM sevadal_members sm
      LEFT JOIN units u ON sm.unit_id = u.id
      WHERE sm.status = 'Active'
        AND (p_gender_filter IS NULL OR sm.gender = p_gender_filter)
        AND sm.unit_id IS NOT NULL
    ) unique_units
  ) unit_data
  ORDER BY unit_number;
  
  -- Get member attendance details
  SELECT COALESCE(json_agg(json_build_object(
    'id', COALESCE(sa.id, gen_random_uuid())::TEXT,
    'member_id', sm.id::TEXT,
    'full_name', sm.full_name,
    'gender', sm.gender,
    'designation', COALESCE(sm.designation, ''),
    'group_local', COALESCE(sm.group_local, ''),
    'unit_id', CASE WHEN sm.unit_id IS NOT NULL THEN sm.unit_id::TEXT ELSE '' END,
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
  ORDER BY sm.full_name;
  
  -- Build final result
  SELECT json_build_object(
    'event', event_info,
    'summary', summary_info,
    'unit_statistics', COALESCE(unit_stats, '[]'::JSON),
    'member_attendance', COALESCE(member_attendance, '[]'::JSON)
  ) INTO result;
  
  RETURN result;
END;
