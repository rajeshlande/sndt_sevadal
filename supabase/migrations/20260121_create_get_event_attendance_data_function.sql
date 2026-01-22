-- Create get_event_attendance_data RPC function
-- This function provides comprehensive attendance data for events including unit statistics

CREATE OR REPLACE FUNCTION public.get_event_attendance_data(
  p_event_id UUID,
  p_gender_filter TEXT DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
  result JSON;
  event_data JSON;
  summary_data JSON;
  unit_stats_data JSON;
  member_attendance_data JSON;
BEGIN
  -- Get event data
  SELECT json_build_object(
    'event_id', event_id::text,
    'event_name', event_name,
    'event_date', event_date::text,
    'location', location,
    'category', category
  ) INTO event_data
  FROM events
  WHERE event_id = p_event_id;

  -- Get summary statistics
  SELECT json_build_object(
    'total_members', COUNT(DISTINCT sm.id),
    'present_count', COUNT(DISTINCT CASE WHEN sa.attendance_status = 'Present' THEN sm.id END),
    'absent_count', COUNT(DISTINCT CASE WHEN sa.attendance_status IS NULL OR sa.attendance_status != 'Present' THEN sm.id END),
    'male_present', COUNT(DISTINCT CASE WHEN sm.gender = 'Male' AND sa.attendance_status = 'Present' THEN sm.id END),
    'female_present', COUNT(DISTINCT CASE WHEN sm.gender = 'Female' AND sa.attendance_status = 'Present' THEN sm.id END),
    'attendance_rate', CASE 
      WHEN COUNT(DISTINCT sm.id) = 0 THEN 0
      ELSE ROUND((COUNT(DISTINCT CASE WHEN sa.attendance_status = 'Present' THEN sm.id END)::numeric / COUNT(DISTINCT sm.id)::numeric * 100), 1)
    END
  ) INTO summary_data
  FROM sevadal_members sm
  LEFT JOIN sevadal_attendance sa ON sm.id = sa.member_id AND sa.event_id = p_event_id
  WHERE sm.status = 'Active'
    AND (p_gender_filter IS NULL OR sm.gender = p_gender_filter);

  -- Get unit statistics
  SELECT json_agg(unit_stat ORDER BY unit_stat.unit_name) INTO unit_stats_data
  FROM (
    SELECT 
      u.unit_id::text as unit_id,
      COALESCE(u.unit_number, 0) as unit_number,
      COALESCE(u.unit_name, 'No Unit') as unit_name,
      COUNT(DISTINCT sm.id) as total_members,
      COUNT(DISTINCT CASE WHEN sa.attendance_status = 'Present' THEN sm.id END) as present_members,
      COUNT(DISTINCT CASE WHEN sm.gender = 'Male' AND sa.attendance_status = 'Present' THEN sm.id END) as male_present,
      COUNT(DISTINCT CASE WHEN sm.gender = 'Female' AND sa.attendance_status = 'Present' THEN sm.id END) as female_present,
      CASE 
        WHEN COUNT(DISTINCT sm.id) = 0 THEN 0
        ELSE ROUND((COUNT(DISTINCT CASE WHEN sa.attendance_status = 'Present' THEN sm.id END)::numeric / COUNT(DISTINCT sm.id)::numeric * 100), 1)
      END as attendance_rate
    FROM units u
    LEFT JOIN sevadal_members sm ON u.unit_id = sm.unit_id AND sm.status = 'Active'
    LEFT JOIN sevadal_attendance sa ON sm.id = sa.member_id AND sa.event_id = p_event_id
    WHERE (p_gender_filter IS NULL OR sm.gender = p_gender_filter OR sm.id IS NULL)
    GROUP BY u.unit_id, u.unit_number, u.unit_name
    HAVING COUNT(DISTINCT sm.id) > 0
  ) unit_stat;

  -- Get member attendance details
  SELECT json_agg(member_att ORDER BY member_att.full_name) INTO member_attendance_data
  FROM (
    SELECT 
      sm.id::text as id,
      sm.id::text as member_id,
      sm.full_name,
      sm.gender,
      COALESCE(sm.designation, '') as designation,
      COALESCE(sm.group_local, '') as group_local,
      COALESCE(u.unit_name, '') as unit_name,
      COALESCE(u.unit_id::text, '') as unit_id,
      COALESCE(sa.attendance_status, 'Absent') as attendance_status,
      sa.attendance_time,
      sa.attendance_date,
      sa.id::text as attendance_id,
      sa.marked_by,
      sa.updated_by,
      sa.event_id::text as event_id,
      COALESCE(sa.remarks, '') as remarks
    FROM sevadal_members sm
    LEFT JOIN sevadal_attendance sa ON sm.id = sa.member_id AND sa.event_id = p_event_id
    LEFT JOIN units u ON sm.unit_id = u.unit_id
    WHERE sm.status = 'Active'
      AND (p_gender_filter IS NULL OR sm.gender = p_gender_filter)
    ORDER BY u.unit_name, sm.full_name
  ) member_att;

  -- Combine all data into final result
  result := json_build_object(
    'event', event_data,
    'summary', summary_data,
    'unit_statistics', COALESCE(unit_stats_data, '[]'::json),
    'member_attendance', COALESCE(member_attendance_data, '[]'::json)
  );

  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;