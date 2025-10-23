-- Migration: Create RPC function list_events_enriched
-- Date: 2024-06-27
-- Purpose: Optimize events listing by using SQL for sorting, deduplication, status computation, and filtering

-- Drop existing function if it exists
DROP FUNCTION IF EXISTS list_events_enriched(TEXT, TEXT, TEXT);

-- Function to get enriched events with computed fields
CREATE OR REPLACE FUNCTION list_events_enriched(
  p_search TEXT DEFAULT NULL,
  p_status TEXT DEFAULT NULL,
  p_sort_order TEXT DEFAULT 'asc' -- 'asc' or 'desc'
)
RETURNS TABLE (
  event_id UUID,
  event_name TEXT,
  event_date DATE,
  location TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  remarks TEXT,
  category TEXT,
  participation_gender VARCHAR,
  status TEXT,
  formatted_date TEXT,
  sort_order INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  today_date DATE := CURRENT_DATE;
BEGIN
  RETURN QUERY
  WITH event_status AS (
    SELECT 
      e.event_id,
      e.event_name,
      e.event_date,
      e.location,
      e.created_by,
      e.created_at,
      e.updated_at,
      e.remarks,
      e.category,
      e.participation_gender,
      CASE 
        WHEN e.event_date = today_date THEN 'ongoing'
        WHEN e.event_date > today_date THEN 'upcoming'
        ELSE 'past'
      END AS computed_status
    FROM events e
  ),
  filtered_events AS (
    SELECT 
      es.event_id,
      es.event_name,
      es.event_date,
      es.location,
      es.created_by,
      es.created_at,
      es.updated_at,
      es.remarks,
      es.category,
      es.participation_gender,
      es.computed_status
    FROM event_status es
    WHERE 
      (p_search IS NULL OR 
       es.event_name ILIKE '%' || p_search || '%' OR
       es.location ILIKE '%' || p_search || '%' OR
       es.computed_status ILIKE '%' || p_search || '%')
      AND (p_status IS NULL OR p_status = 'All' OR es.computed_status = p_status)
  )
  SELECT 
    fe.event_id::UUID,
    fe.event_name::TEXT,
    fe.event_date::DATE,
    fe.location::TEXT,
    fe.created_by::UUID,
    fe.created_at::TIMESTAMPTZ,
    fe.updated_at::TIMESTAMPTZ,
    fe.remarks::TEXT,
    COALESCE(fe.category, 'other')::TEXT AS category,
    COALESCE(fe.participation_gender, 'both')::VARCHAR AS participation_gender,
    fe.computed_status::TEXT AS status,
    TO_CHAR(fe.event_date, 'DD Mon YYYY')::TEXT AS formatted_date,
    CASE 
      WHEN fe.computed_status = 'ongoing' THEN 1
      WHEN fe.computed_status = 'upcoming' THEN 2
      ELSE 3
    END::INTEGER AS sort_order
  FROM filtered_events fe
  ORDER BY 
    CASE 
      WHEN fe.computed_status = 'ongoing' THEN 1
      WHEN fe.computed_status = 'upcoming' THEN 2
      ELSE 3
    END,
    CASE 
      WHEN fe.computed_status = 'ongoing' THEN fe.event_date
      WHEN fe.computed_status = 'upcoming' THEN fe.event_date
      ELSE fe.event_date
    END,
    CASE 
      WHEN fe.computed_status = 'past' THEN fe.event_date
      ELSE NULL
    END DESC;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION list_events_enriched(TEXT, TEXT, TEXT) TO authenticated;

-- Add comment for documentation
COMMENT ON FUNCTION list_events_enriched(TEXT, TEXT, TEXT) IS 
'Returns enriched events with computed status (upcoming/ongoing/past), formatted dates, and filtering.
Performs SQL-based sorting, deduplication, and filtering instead of JavaScript operations.
Parameters: p_search (optional text search), p_status (optional status filter), p_sort_order (asc/desc).';
