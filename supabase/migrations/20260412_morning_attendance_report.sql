-- Monthly Attendance Report Module - RPC Functions
-- Created: 2026-04-12
-- Updated: 2026-04-12 - Fixed joins to match actual schema

-- Drop old versions first to avoid overloading conflicts
DROP FUNCTION IF EXISTS get_monthly_morning_report(TEXT);
DROP FUNCTION IF EXISTS get_member_morning_detail(UUID, TEXT);
DROP FUNCTION IF EXISTS get_monthly_morning_summary_stats(TEXT);
DROP FUNCTION IF EXISTS get_monthly_summary_stats(TEXT);

-- ============================================
-- RPC Function: get_monthly_morning_report
-- Purpose: Get aggregated monthly report for all members with duties
-- Schema notes:
--   - morning_satsang_duty has full_name directly (denormalized)
--   - morning_satsang_attendance unique on (member_id, event_id) — one row per member per event
--   - Join attendance on (member_id, event_id) only — no attendance_date join
-- ============================================
CREATE OR REPLACE FUNCTION get_monthly_morning_report(p_month TEXT)
RETURNS TABLE (
  member_id UUID,
  full_name TEXT,
  gender TEXT,
  total_duty BIGINT,
  present_count BIGINT,
  absent_count BIGINT,
  attendance_percentage DECIMAL(5,2)
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    d.member_id,
    d.full_name,
    MAX(d.gender) AS gender,
    COUNT(DISTINCT d.id)::BIGINT AS total_duty,
    COUNT(DISTINCT CASE
      WHEN a.attendance_status IN ('Present', 'Present on Vardi') THEN a.id
    END)::BIGINT AS present_count,
    (COUNT(DISTINCT d.id) - COUNT(DISTINCT CASE
      WHEN a.attendance_status IN ('Present', 'Present on Vardi') THEN a.id
    END))::BIGINT AS absent_count,
    ROUND(
      (COUNT(DISTINCT CASE
        WHEN a.attendance_status IN ('Present', 'Present on Vardi') THEN a.id
      END)::DECIMAL
      / NULLIF(COUNT(DISTINCT d.id), 0)) * 100, 2
    ) AS attendance_percentage
  FROM morning_satsang_duty d
  LEFT JOIN morning_satsang_attendance a
    ON a.member_id = d.member_id
    AND a.event_id = d.event_id
  WHERE DATE_TRUNC('month', d.duty_date) = DATE_TRUNC('month', p_month::date)
  GROUP BY d.member_id, d.full_name
  ORDER BY attendance_percentage DESC NULLS LAST, d.full_name ASC;
END;
$$;

-- ============================================
-- RPC Function: get_member_morning_detail
-- Purpose: Get daily breakdown for a specific member
-- Schema notes:
--   - Join attendance on (member_id, event_id) only
--   - events PK is event_id
-- ============================================
CREATE OR REPLACE FUNCTION get_member_morning_detail(p_member_id UUID, p_month TEXT)
RETURNS TABLE (
  duty_date DATE,
  day_of_week TEXT,
  status TEXT,
  remarks TEXT,
  event_name TEXT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    d.duty_date,
    TRIM(TO_CHAR(d.duty_date, 'Day')) AS day_of_week,
    COALESCE(a.attendance_status, 'Absent') AS status,
    COALESCE(a.remarks, '') AS remarks,
    e.event_name
  FROM morning_satsang_duty d
  LEFT JOIN morning_satsang_attendance a
    ON a.member_id = d.member_id
    AND a.event_id = d.event_id
  LEFT JOIN events e
    ON e.event_id = d.event_id
  WHERE d.member_id = p_member_id
    AND DATE_TRUNC('month', d.duty_date) = DATE_TRUNC('month', p_month::date)
  ORDER BY d.duty_date ASC;
END;
$$;

-- ============================================
-- RPC Function: get_monthly_morning_summary_stats
-- Purpose: Get aggregate statistics for the month
-- Schema notes:
--   - Counts distinct members from duty table (no sevadal_members join needed)
--   - perfect_attendance = has duties this month AND no 'Absent' attendance record
-- ============================================
CREATE OR REPLACE FUNCTION get_monthly_morning_summary_stats(p_month TEXT)
RETURNS TABLE (
  total_members BIGINT,
  total_duties BIGINT,
  avg_attendance DECIMAL(5,2),
  perfect_attendance_count BIGINT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  WITH duty_stats AS (
    SELECT
      d.member_id,
      COUNT(DISTINCT d.id) AS duty_count,
      COUNT(DISTINCT CASE
        WHEN a.attendance_status IN ('Present', 'Present on Vardi') THEN a.id
      END) AS present_count
    FROM morning_satsang_duty d
    LEFT JOIN morning_satsang_attendance a
      ON a.member_id = d.member_id
      AND a.event_id = d.event_id
    WHERE DATE_TRUNC('month', d.duty_date) = DATE_TRUNC('month', p_month::date)
    GROUP BY d.member_id
  )
  SELECT
    COUNT(DISTINCT ds.member_id)::BIGINT AS total_members,
    SUM(ds.duty_count)::BIGINT AS total_duties,
    ROUND(
      AVG(
        CASE WHEN ds.duty_count > 0
          THEN (ds.present_count::DECIMAL / ds.duty_count) * 100
          ELSE 0
        END
      ), 2
    ) AS avg_attendance,
    COUNT(DISTINCT CASE
      WHEN ds.present_count = ds.duty_count AND ds.duty_count > 0
      THEN ds.member_id
    END)::BIGINT AS perfect_attendance_count
  FROM duty_stats ds;
END;
$$;
