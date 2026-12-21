-- ============================================================================
--  SNDT SEVADAL — RELIEF SCRIPT (apply schema.sql v1.3.3 deltas to LIVE)
--  Generated 2026-12-16 from schema.sql v1.3.3 — verbatim sections.
--
--  Live-state recon (PostgREST probes, 2026-12-16):
--    * sevadal_attendance_view  — v1.3.2 columns CONFIRMED live (event_id,
--      member_name, gender resolve) .............. nothing to do
--    * upsert_attendance_record — CONFIRMED live (v1.3.1) .... re-apply below
--      only to add the SET search_path hardening (idempotent)
--    * get_event_attendance_data — EXISTS but version UNKNOWN (can't execute
--      as anon). The v1.3.3 nested-aggregate fix (error 42803) is the
--      Event Attendance Report blocker — apply below (idempotent).
--
--  SAFE TO RUN TWICE. Run as the postgres/SQL-editor role (Dashboard:
--  SQL Editor > New query > paste > Run).
-- ============================================================================

DROP FUNCTION IF EXISTS public.get_event_attendance_data(UUID, TEXT);
CREATE OR REPLACE FUNCTION public.get_event_attendance_data(
    p_event_id     UUID,
    p_gender_filter TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
    event_info JSON;
    summary_info JSON;
    unit_stats JSON;
    member_attendance JSON;
    result JSON;
BEGIN
    SELECT json_build_object(
        'event_id', e.event_id::TEXT, 'event_name', e.event_name,
        'event_date', e.event_date::TEXT, 'location', e.location,
        'category', e.category
    ) INTO event_info
    FROM public.events e
    WHERE e.event_id = p_event_id;

    SELECT json_build_object(
        'total_members',  COUNT(DISTINCT sm.id),
        'present_count',  COUNT(DISTINCT CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN sm.id END),
        'absent_count',   COUNT(DISTINCT CASE WHEN COALESCE(sa.attendance_status, 'Absent') = 'Absent' THEN sm.id END),
        'male_present',   COUNT(DISTINCT CASE WHEN LOWER(sm.gender) = 'male' AND sa.attendance_status IN ('Present', 'Present on Vardi') THEN sm.id END),
        'female_present', COUNT(DISTINCT CASE WHEN LOWER(sm.gender) = 'female' AND sa.attendance_status IN ('Present', 'Present on Vardi') THEN sm.id END),
        'attendance_rate', CASE
            WHEN COUNT(DISTINCT sm.id) > 0 THEN
                ROUND((COUNT(DISTINCT CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN sm.id END)::NUMERIC
                     / COUNT(DISTINCT sm.id)) * 100, 2)
            ELSE 0
        END
    ) INTO summary_info
    FROM public.sevadal_members sm
    LEFT JOIN public.sevadal_attendance sa ON sm.id = sa.member_id AND sa.event_id = p_event_id
    WHERE sm.status = 'Active'
      AND (p_gender_filter IS NULL OR LOWER(sm.gender) = LOWER(p_gender_filter));

    -- Nested aggregates are illegal in PostgreSQL (42803 "aggregate function
    -- calls cannot be nested") — the previous form wrapped COUNT(...) inside
    -- json_agg(...) over a GROUP BY, so EVERY call to this RPC failed at
    -- execution and the Event Attendance Report never fetched data
    -- (live incident 2026-12-17). Aggregate the grouped rows from a
    -- subquery instead. Gender compares are case-insensitive (stored
    -- values are 'Male'/'Female').
    SELECT COALESCE(json_agg(g.unit_row ORDER BY g.ord), '[]'::JSON) INTO unit_stats
    FROM (
        SELECT
            u.number AS ord,
            json_build_object(
                'unit_id', u.id::TEXT, 'unit_number', u.number, 'unit_name', u.name,
                'total_members',  COUNT(DISTINCT sm.id),
                'present_members', COUNT(DISTINCT CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN sm.id END),
                'male_present',   COUNT(DISTINCT CASE WHEN LOWER(sm.gender) = 'male' AND sa.attendance_status IN ('Present', 'Present on Vardi') THEN sm.id END),
                'female_present', COUNT(DISTINCT CASE WHEN LOWER(sm.gender) = 'female' AND sa.attendance_status IN ('Present', 'Present on Vardi') THEN sm.id END),
                'attendance_rate', CASE
                    WHEN COUNT(DISTINCT sm.id) > 0 THEN
                        ROUND((COUNT(DISTINCT CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN sm.id END)::NUMERIC
                             / COUNT(DISTINCT sm.id)) * 100, 2)
                    ELSE 0
                END
            ) AS unit_row
        FROM public.units u
        LEFT JOIN public.sevadal_members sm ON u.id = sm.unit_id AND sm.status = 'Active'
        LEFT JOIN public.sevadal_attendance sa ON sm.id = sa.member_id AND sa.event_id = p_event_id
        WHERE u.id IS NOT NULL
          AND (p_gender_filter IS NULL OR LOWER(sm.gender) = LOWER(p_gender_filter) OR sm.gender IS NULL)
        GROUP BY u.id, u.number, u.name
        ORDER BY u.number
    ) g;

    SELECT COALESCE(json_agg(json_build_object(
        'id', COALESCE(sa.id, gen_random_uuid())::TEXT,
        'member_id', sm.id::TEXT, 'full_name', sm.full_name, 'gender', sm.gender,
        'designation', COALESCE(sm.designation, ''),
        'group_local', COALESCE(sm.group_local, ''),
        'unit_id', CASE WHEN u.id IS NOT NULL THEN u.id::TEXT ELSE '' END,
        'unit_number', COALESCE(u.number, 0),
        'unit_name', COALESCE(u.name, 'No Unit'),
        'attendance_status', COALESCE(sa.attendance_status, 'Absent'),
        'attendance_time', CASE WHEN sa.attendance_time IS NOT NULL
                                THEN TO_CHAR(sa.attendance_time, 'HH24:MI') ELSE NULL END,
        'remarks', COALESCE(sa.remarks, '')
    ) ORDER BY u.number, sm.full_name), '[]'::JSON) INTO member_attendance
    FROM public.sevadal_members sm
    LEFT JOIN public.sevadal_attendance sa ON sm.id = sa.member_id AND sa.event_id = p_event_id
    LEFT JOIN public.units u ON sm.unit_id = u.id
    WHERE sm.status = 'Active'
      AND (p_gender_filter IS NULL OR LOWER(sm.gender) = LOWER(p_gender_filter));

    SELECT json_build_object(
        'event', event_info,
        'summary', summary_info,
        'unit_statistics', COALESCE(unit_stats, '[]'::JSON),
        'member_attendance', COALESCE(member_attendance, '[]'::JSON)
    ) INTO result;

    RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION public.upsert_attendance_record(
    p_member_id         uuid,
    p_event_id          uuid,
    p_attendance_status text DEFAULT 'Present'::text,
    p_attendance_time   time without time zone DEFAULT NULL::time without time zone,
    p_attendance_date   date DEFAULT CURRENT_DATE,
    p_remarks           text DEFAULT NULL::text,
    p_check_in_method   text DEFAULT 'manual'::text,
    p_qr_scanned_at     timestamp with time zone DEFAULT NULL::timestamp with time zone,
    p_marked_by         uuid DEFAULT NULL::uuid,
    p_updated_by        uuid DEFAULT NULL::uuid
)
RETURNS TABLE(success boolean, message text, record_id uuid, action text)
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
    existing_record RECORD;
    v_now timestamp with time zone;
BEGIN
    v_now := NOW();

    SELECT * INTO existing_record
    FROM sevadal_attendance
    WHERE member_id = p_member_id AND event_id = p_event_id;

    IF existing_record.id IS NOT NULL THEN
        UPDATE sevadal_attendance
        SET
            attendance_status = p_attendance_status,
            attendance_time = p_attendance_time,
            attendance_date = p_attendance_date,
            remarks = p_remarks,
            check_in_method = p_check_in_method,
            qr_scanned_at = p_qr_scanned_at,
            updated_at = v_now,
            updated_by = p_updated_by
        WHERE id = existing_record.id;

        RETURN QUERY
        SELECT
            TRUE as success,
            'Attendance record updated successfully' as message,
            existing_record.id as record_id,
            'updated';

    ELSE
        INSERT INTO sevadal_attendance (
            member_id,
            event_id,
            attendance_status,
            attendance_time,
            attendance_date,
            remarks,
            check_in_method,
            qr_scanned_at,
            marked_by,
            updated_by,
            created_at,
            updated_at
        ) VALUES (
            p_member_id,
            p_event_id,
            p_attendance_status,
            p_attendance_time,
            p_attendance_date,
            p_remarks,
            p_check_in_method,
            p_qr_scanned_at,
            p_marked_by,
            p_updated_by,
            v_now,
            v_now
        );

        RETURN QUERY
        SELECT
            TRUE as success,
            'Attendance record created successfully' as message,
            (SELECT id FROM sevadal_attendance WHERE member_id = p_member_id AND event_id = p_event_id LIMIT 1),
            'inserted';
    END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_event_attendance_data(UUID, TEXT)                 TO authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_attendance_record(UUID, UUID, TEXT, TIME, DATE, TEXT, TEXT, TIMESTAMPTZ, UUID, UUID) TO authenticated;

INSERT INTO public.schema_version (version, description, source)
VALUES (
    '1.3.1',
    'upsert_attendance_record captured from live and defined (last live-only object)',
    'schema.sql v1.3.1 (T015, pg_get_functiondef 2026-12-17)'
)
ON CONFLICT (version) DO NOTHING;;

INSERT INTO public.schema_version (version, description, source)
VALUES (
    '1.3.2',
    'sevadal_attendance_view: +event_id, +member_name alias, +gender (Member Attendance Report contract)',
    'schema.sql v1.3.2 (live runtime error 2026-12-17)'
)
ON CONFLICT (version) DO NOTHING;;

INSERT INTO public.schema_version (version, description, source)
VALUES (
    '1.3.3',
    'get_event_attendance_data: nested-aggregate fix (42803) + case-insensitive gender + remarks key',
    'schema.sql v1.3.3 (live incident 2026-12-17, Event Attendance Report)'
)
ON CONFLICT (version) DO NOTHING;



-- ============================================================================
--  PATCH (2026-12-16): §12.2 function-EXECUTE lockdown — REQUIRED.
--  The DROP FUNCTION + CREATE in §10.4 above reset the function ACL to
--  Postgres defaults (EXECUTE to PUBLIC), so anon could call the report RPC
--  (member PII) after the first run. These three lines (schema.sql §12.2,
--  verbatim) restore the lockdown. Idempotent — safe to run repeatedly.
-- ============================================================================

REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM anon, PUBLIC;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
