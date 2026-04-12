-- Morning Satsang Attendance: tables, triggers, RLS, RPCs, unified view
-- Business rules enforced in SECURITY DEFINER RPCs + RLS + constraints.
--
-- NOTE: get_monthly_morning_report, get_member_morning_detail, and
--       get_monthly_morning_summary_stats are defined in
--       20260412_morning_attendance_report.sql (TEXT param, includes gender
--       and absent_count). The old date-typed version is dropped below.

-- ---------------------------------------------------------------------------
-- Helper: role checks (used by RLS + RPC authorization)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.morning_satsang_can_assign()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT role IN ('admin', 'sevadal_adhikari') FROM public.users WHERE id = auth.uid()),
    false
  );
$$;

CREATE OR REPLACE FUNCTION public.morning_satsang_can_mark()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT role IN ('admin', 'sevadal_adhikari', 'moderator') FROM public.users WHERE id = auth.uid()),
    false
  );
$$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.morning_satsang_duty (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events (event_id) ON DELETE CASCADE,
  duty_date date NOT NULL,
  member_id uuid NOT NULL REFERENCES public.sevadal_members (id) ON DELETE CASCADE,
  new_p_no text NULL,
  full_name text NOT NULL,
  contact_no text NULL,
  gender text NULL,
  group_local text NULL,
  registration_status text NULL,
  status text NULL,
  created_by uuid NULL DEFAULT auth.uid() REFERENCES public.users (id),
  created_at timestamptz NULL DEFAULT now(),
  CONSTRAINT morning_satsang_duty_pkey PRIMARY KEY (id),
  CONSTRAINT morning_satsang_duty_member_date_unique UNIQUE (duty_date, member_id)
);

CREATE INDEX IF NOT EXISTS idx_morning_duty_date ON public.morning_satsang_duty USING btree (duty_date);
CREATE INDEX IF NOT EXISTS idx_morning_duty_member_id ON public.morning_satsang_duty USING btree (member_id);
CREATE INDEX IF NOT EXISTS idx_morning_duty_event_id ON public.morning_satsang_duty USING btree (event_id);

CREATE TABLE IF NOT EXISTS public.morning_satsang_attendance (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.sevadal_members (id) ON DELETE CASCADE,
  attendance_date date NOT NULL,
  attendance_status text NOT NULL,
  remarks text NULL,
  created_at timestamptz NULL DEFAULT now(),
  marked_by uuid NULL DEFAULT auth.uid(),
  event_id uuid NOT NULL REFERENCES public.events (event_id) ON DELETE CASCADE,
  attendance_time time NULL,
  updated_at timestamptz NULL,
  updated_by uuid NULL,
  absent_reason text NULL,
  check_in_method text NULL DEFAULT 'manual'::text,
  qr_scanned_at timestamptz NULL,
  CONSTRAINT morning_satsang_attendance_pkey PRIMARY KEY (id),
  CONSTRAINT morning_satsang_attendance_member_event_unique UNIQUE (member_id, event_id),
  CONSTRAINT morning_satsang_attendance_status_check CHECK (
    attendance_status = ANY (
      ARRAY['Present on Vardi'::text, 'Present'::text, 'Absent'::text]
    )
  ),
  CONSTRAINT morning_satsang_attendance_check_in_check CHECK (
    check_in_method = ANY (ARRAY['manual'::text, 'qr_scan'::text])
  )
);

CREATE INDEX IF NOT EXISTS idx_morning_attendance_event_id ON public.morning_satsang_attendance USING btree (event_id);
CREATE INDEX IF NOT EXISTS idx_morning_attendance_member_id ON public.morning_satsang_attendance USING btree (member_id);
CREATE INDEX IF NOT EXISTS idx_morning_attendance_date ON public.morning_satsang_attendance USING btree (attendance_date);

-- ---------------------------------------------------------------------------
-- Trigger: metadata
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_morning_satsang_attendance_metadata()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.marked_by := COALESCE(NEW.marked_by, auth.uid());
    NEW.created_at := COALESCE(NEW.created_at, now());
  END IF;
  IF TG_OP = 'UPDATE' THEN
    NEW.updated_at := now();
    NEW.updated_by := auth.uid();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_set_morning_attendance_metadata ON public.morning_satsang_attendance;
CREATE TRIGGER trigger_set_morning_attendance_metadata
  BEFORE INSERT OR UPDATE ON public.morning_satsang_attendance
  FOR EACH ROW
  EXECUTE FUNCTION public.set_morning_satsang_attendance_metadata();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
ALTER TABLE public.morning_satsang_duty ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.morning_satsang_attendance ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "morning_duty_select_authenticated" ON public.morning_satsang_duty;
CREATE POLICY "morning_duty_select_authenticated"
  ON public.morning_satsang_duty FOR SELECT
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "morning_duty_write_assign_roles" ON public.morning_satsang_duty;
CREATE POLICY "morning_duty_write_assign_roles"
  ON public.morning_satsang_duty FOR ALL
  USING (public.morning_satsang_can_assign())
  WITH CHECK (public.morning_satsang_can_assign());

DROP POLICY IF EXISTS "morning_attendance_select_authenticated" ON public.morning_satsang_attendance;
CREATE POLICY "morning_attendance_select_authenticated"
  ON public.morning_satsang_attendance FOR SELECT
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "morning_attendance_write_mark_roles" ON public.morning_satsang_attendance;
DROP POLICY IF EXISTS "morning_attendance_insert_mark" ON public.morning_satsang_attendance;
DROP POLICY IF EXISTS "morning_attendance_update_mark" ON public.morning_satsang_attendance;
DROP POLICY IF EXISTS "morning_attendance_delete_assign" ON public.morning_satsang_attendance;

CREATE POLICY "morning_attendance_insert_mark"
  ON public.morning_satsang_attendance FOR INSERT
  WITH CHECK (public.morning_satsang_can_mark());

CREATE POLICY "morning_attendance_update_mark"
  ON public.morning_satsang_attendance FOR UPDATE
  USING (public.morning_satsang_can_mark())
  WITH CHECK (public.morning_satsang_can_mark());

CREATE POLICY "morning_attendance_delete_assign"
  ON public.morning_satsang_attendance FOR DELETE
  USING (public.morning_satsang_can_assign());

-- ---------------------------------------------------------------------------
-- RPC: list members for assignment
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.list_morning_members_for_assignment(
  p_gender text DEFAULT NULL,
  p_group_local text DEFAULT NULL
)
RETURNS TABLE (
  member_id uuid,
  full_name text,
  gender text,
  group_local text,
  last_duty_date date
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.morning_satsang_can_assign() THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  RETURN QUERY
  SELECT
    sm.id AS member_id,
    sm.full_name::text,
    sm.gender::text,
    sm.group_local::text,
    (SELECT MAX(d.duty_date) FROM public.morning_satsang_duty d WHERE d.member_id = sm.id) AS last_duty_date
  FROM public.sevadal_members sm
  WHERE sm.status = 'Active'
    AND (p_gender IS NULL OR lower(trim(sm.gender)) = lower(trim(p_gender)))
    AND (p_group_local IS NULL OR trim(COALESCE(sm.group_local, '')) = trim(p_group_local))
  ORDER BY last_duty_date ASC NULLS FIRST, sm.full_name;
END;
$$;

GRANT EXECUTE ON FUNCTION public.list_morning_members_for_assignment(text, text) TO authenticated;

-- ---------------------------------------------------------------------------
-- RPC: auto rotation duty assignment
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.assign_morning_vardi(
  p_date date,
  p_event_id uuid,
  p_limit int DEFAULT 4
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inserted int := 0;
BEGIN
  IF NOT public.morning_satsang_can_assign() THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  IF p_limit IS NULL OR p_limit < 1 THEN
    RAISE EXCEPTION 'invalid limit';
  END IF;

  INSERT INTO public.morning_satsang_duty (
    duty_date, event_id, member_id, full_name, new_p_no,
    contact_no, gender, group_local, registration_status, status, created_by
  )
  SELECT
    p_date, p_event_id, m.id, m.full_name, m.new_p_no,
    m.contact_no, m.gender, m.group_local, m.registration_status, m.status::text, auth.uid()
  FROM public.sevadal_members m
  LEFT JOIN LATERAL (
    SELECT MAX(d.duty_date) AS last_duty
    FROM public.morning_satsang_duty d
    WHERE d.member_id = m.id
  ) ld ON TRUE
  WHERE m.status = 'Active'
    AND NOT EXISTS (
      SELECT 1 FROM public.morning_satsang_duty x
      WHERE x.duty_date = p_date AND x.member_id = m.id
    )
  ORDER BY ld.last_duty ASC NULLS FIRST, m.full_name
  LIMIT p_limit;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;

  RETURN jsonb_build_object('success', true, 'assigned', v_inserted, 'duty_date', p_date, 'event_id', p_event_id);
END;
$$;

GRANT EXECUTE ON FUNCTION public.assign_morning_vardi(date, uuid, int) TO authenticated;

-- ---------------------------------------------------------------------------
-- RPC: manual duty from selected member ids
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.assign_morning_duty_selected(
  p_date date,
  p_event_id uuid,
  p_member_ids uuid[]
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inserted int := 0;
BEGIN
  IF NOT public.morning_satsang_can_assign() THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  IF p_member_ids IS NULL OR array_length(p_member_ids, 1) IS NULL THEN
    RETURN jsonb_build_object('success', true, 'assigned', 0);
  END IF;

  INSERT INTO public.morning_satsang_duty (
    duty_date, event_id, member_id, full_name, new_p_no,
    contact_no, gender, group_local, registration_status, status, created_by
  )
  SELECT
    p_date, p_event_id, m.id, m.full_name, m.new_p_no,
    m.contact_no, m.gender, m.group_local, m.registration_status, m.status::text, auth.uid()
  FROM public.sevadal_members m
  WHERE m.status = 'Active'
    AND m.id = ANY (p_member_ids)
  ON CONFLICT (duty_date, member_id) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;

  RETURN jsonb_build_object('success', true, 'assigned', v_inserted, 'duty_date', p_date, 'event_id', p_event_id);
END;
$$;

GRANT EXECUTE ON FUNCTION public.assign_morning_duty_selected(date, uuid, uuid[]) TO authenticated;

-- ---------------------------------------------------------------------------
-- RPC: roster for marking
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_morning_marking_roster(
  p_duty_date date,
  p_event_id uuid
)
RETURNS TABLE (
  member_id uuid,
  full_name text,
  gender text,
  group_local text,
  attendance_status text,
  attendance_time time without time zone
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    d.member_id,
    d.full_name,
    d.gender,
    d.group_local,
    a.attendance_status::text,
    a.attendance_time
  FROM public.morning_satsang_duty d
  LEFT JOIN public.morning_satsang_attendance a
    ON a.member_id = d.member_id
    AND a.event_id = d.event_id
    AND a.attendance_date = d.duty_date
  WHERE d.duty_date = p_duty_date
    AND d.event_id = p_event_id
  ORDER BY d.full_name;
$$;

GRANT EXECUTE ON FUNCTION public.get_morning_marking_roster(date, uuid) TO authenticated;

-- ---------------------------------------------------------------------------
-- RPC: bulk mark attendance
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.mark_morning_attendance(p_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  rec jsonb;
  v_processed int := 0;
BEGIN
  IF NOT public.morning_satsang_can_mark() THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  IF p_payload IS NULL OR jsonb_typeof(p_payload) <> 'array' THEN
    RAISE EXCEPTION 'payload must be a JSON array';
  END IF;

  FOR rec IN SELECT * FROM jsonb_array_elements(p_payload)
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM public.morning_satsang_duty d
      WHERE d.member_id = (rec->>'member_id')::uuid
        AND d.duty_date = (rec->>'attendance_date')::date
        AND d.event_id = (rec->>'event_id')::uuid
    ) THEN
      CONTINUE;
    END IF;

    INSERT INTO public.morning_satsang_attendance (
      member_id, attendance_date, attendance_status, event_id,
      attendance_time, marked_by, check_in_method, remarks
    )
    VALUES (
      (rec->>'member_id')::uuid,
      (rec->>'attendance_date')::date,
      COALESCE(rec->>'status', 'Present on Vardi'),
      (rec->>'event_id')::uuid,
      CASE
        WHEN rec ? 'attendance_time' AND rec->>'attendance_time' IS NOT NULL AND rec->>'attendance_time' <> ''
        THEN (rec->>'attendance_time')::time
        ELSE (now() AT TIME ZONE 'Asia/Kolkata')::time
      END,
      auth.uid(),
      COALESCE(rec->>'check_in_method', 'manual'),
      NULLIF(rec->>'remarks', '')
    )
    ON CONFLICT (member_id, event_id) DO UPDATE SET
      attendance_date    = EXCLUDED.attendance_date,
      attendance_status  = EXCLUDED.attendance_status,
      attendance_time    = EXCLUDED.attendance_time,
      remarks            = COALESCE(EXCLUDED.remarks, morning_satsang_attendance.remarks),
      check_in_method    = EXCLUDED.check_in_method
    WHERE EXISTS (
      SELECT 1 FROM public.morning_satsang_duty d2
      WHERE d2.member_id = EXCLUDED.member_id
        AND d2.duty_date  = EXCLUDED.attendance_date
        AND d2.event_id   = EXCLUDED.event_id
    );

    v_processed := v_processed + 1;
  END LOOP;

  RETURN jsonb_build_object('success', true, 'processed', v_processed);
END;
$$;

GRANT EXECUTE ON FUNCTION public.mark_morning_attendance(jsonb) TO authenticated;

-- ---------------------------------------------------------------------------
-- Drop old monthly report RPC (superseded by 20260412_morning_attendance_report.sql)
-- The new version uses TEXT param and returns gender + absent_count columns.
-- ---------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.get_monthly_morning_report(date);

-- ---------------------------------------------------------------------------
-- Unified analytics view (weekly/event + morning)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.all_attendance AS
SELECT
  'morning'::text AS type,
  m.member_id,
  m.attendance_date,
  m.attendance_status,
  m.event_id
FROM public.morning_satsang_attendance m
UNION ALL
SELECT
  'weekly'::text AS type,
  s.member_id,
  s.attendance_date,
  s.attendance_status,
  s.event_id
FROM public.sevadal_attendance s;

COMMENT ON VIEW public.all_attendance IS 'Union of morning satsang and event (sevadal) attendance for analytics.';

GRANT SELECT ON public.all_attendance TO authenticated;

NOTIFY pgrst, 'reload schema';
