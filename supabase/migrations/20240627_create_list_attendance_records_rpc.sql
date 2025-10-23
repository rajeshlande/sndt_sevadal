-- Migration: Create RPC function list_attendance_records
-- Date: 2024-06-27
-- Purpose: Optimize attendance records listing by using SQL for filtering, sorting, and date formatting
--          Moves date formatting from frontend to backend for better performance

-- Drop existing function if it exists
DROP FUNCTION IF EXISTS list_attendance_records(TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER);

-- Function to get attendance records with formatted dates and filtering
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

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION list_attendance_records(TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER) TO authenticated;

-- Add comment for documentation
COMMENT ON FUNCTION list_attendance_records(TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER) IS 
'Returns attendance records with formatted dates and filtering. 
Performs SQL-based date formatting, filtering, and sorting instead of JavaScript operations.
Parameters: 
  p_date_filter (optional date filter),
  p_status_filter (optional status filter),
  p_gender_filter (optional gender filter),
  p_sort_column (column to sort by: event_date, full_name, event_name),
  p_limit (max records to return),
  p_offset (offset for pagination).
Returns formatted dates in DD Mon YYYY format and times in HH24:MI format.';

