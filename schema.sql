-- ============================================================================
--  SNDT SEVADAL — SUPABASE DATABASE SCHEMA
--  SINGLE SOURCE OF TRUTH
-- ============================================================================
--  File:     schema.sql
--  Version:  1.3.3
--  Date:     2026-12-16
--  Applies:  PostgreSQL 15+ (Supabase project uses PG 17)
--
--  CHANGELOG
--  ---------
--  1.3.3 (2026-12-17): get_event_attendance_data fixed — unit_statistics used
--        nested aggregates (COUNT inside json_agg over GROUP BY), illegal in
--        Postgres (42803), so EVERY RPC call failed and the Event Attendance
--        Report showed no data; rebuilt via grouped subquery. Also: gender
--        compares made case-insensitive ('Male'/'Female' stored vs 'male'
--        filters — male/female counts were always 0), +remarks in
--        member_attendance payload.
--  1.3.2 (2026-12-17): sevadal_attendance_view +event_id, +member_name
--        (compat alias of full_name), +gender — the Member Attendance Report
--        (AttendanceReport.vue) selects '*' and filters event_id via an
--        untyped cast, outside the database.ts contract (runtime error
--        "column sevadal_attendance_view.event_id does not exist").
--  1.3.1 (2026-12-17): upsert_attendance_record captured from the live DB and
--        defined (§10.11, verbatim + SET search_path per file standard) — the
--        last live-only object; grants line added (§12). database.ts Returns
--        widened to the real TABLE(success, message, record_id, action).
--  1.3.0 (2026-12-17): live-evidence captures (T015) — zones/kshetras recreated
--        (§2.1, exact live columns); sevadal_attendance_view recreated (§8.1,
--        security_invoker — it was missing live and report screens were
--        failing); telegram_link_codes added to the removed list (§12.1);
--        schema_version stamps made idempotent (ON CONFLICT); §11 policy
--        convergence sweep drops orphaned legacy policies (incl. ones
--        referencing missing functions, which broke queries on sevadal_members).
--  1.2.0 (2026-12-16): skills-audit hardening — users RLS privilege-escalation
--        fix (own-row read, admin-only writes); EXECUTE revoked from
--        anon/PUBLIC on all functions (12.2); policies modernized
--        (TO authenticated, (select auth.uid()), explicit WITH CHECK);
--        13 FK/join indexes (4.x); §13.6 records live-only functions truth.
--  1.1.1 (2026-12-16): telegram_users removed as unused (owner decision);
--        §12.1 drops it on apply. §13.5 note updated. No other changes.
--  1.1.0 (2026-12-16): role matrix encoded (owner-approved, spec 001 R8):
--        new helpers is_admin/is_sevadal_adhikari/is_moderator/can_manage_core/
--        can_mark_attendance; §11 policies for events, sevadal_members,
--        sevadal_attendance, id_cards, id_card_transactions rewritten
--        (read = all authenticated; manage = admin/sevadal_adhikari;
--        mark attendance = +moderator). Role source: public.users.role
--        (src/stores/auth.ts reads the same table). morning_satsang_can_*
--        rebuilt on the helpers (semantics unchanged).
--  1.0.1 (2026-12-16): all_attendance view recreated WITH (security_invoker = true)
--        (H-03 — view owner must not bypass RLS). No other changes.
--  1.0.0 (2026-05-21): initial consolidated schema (single source of truth).
--
--  PURPOSE
--  -------
--  This file defines the COMPLETE database schema for the Sevadal Member
--  Management System: tables, indexes, constraints, triggers, functions,
--  views, RLS policies and grants. It consolidates and replaces the former
--  supabase/migrations/ folder (17 files, 2026-01-15 .. 2026-04-12).
--
--  HOW TO APPLY
--  ------------
--  * Fresh database:      psql "$DATABASE_URL" -f schema.sql
--  * Existing database:   psql "$DATABASE_URL" -f schema.sql
--                         (the file is idempotent — re-running converges to
--                          the same state; it is safe to run repeatedly)
--  * Supabase CLI:        supabase db execute --file schema.sql  (or SQL editor)
--
--  VERSIONING POLICY
--  -----------------
--  1. This file is the only place schema changes are made from now on.
--  2. Every schema change bumps the version below (semver:
--     MAJOR = breaking/rebuild, MINOR = additive, PATCH = fixes).
--  3. Update the CHANGELOG header AND insert a row into public.schema_version.
--  4. Never edit history: append to the CHANGELOG, change the DDL in place.
--
--  CHANGELOG
--  ---------
--  v1.0.0  2026-12-16  Initial consolidation of supabase/migrations/* into a
--                      single idempotent file. See "CONSOLIDATION NOTES" at
--                      the bottom of this file for the full mapping of source
--                      migrations and the corrections applied during
--                      consolidation.
--
--  TABLE OF CONTENTS
--  -----------------
--   0. Schema version tracking
--   1. User management        (profiles, users, user_settings, notifications)
--   2. Organisation           (units)
--   3. Members                (sevadal_members)
--   4. Events                 (events)
--   5. Attendance             (sevadal_attendance)
--   6. ID cards               (id_cards, id_card_transactions)
--   7. Morning Satsang        (morning_satsang_duty, morning_satsang_attendance)
--   8. Views                  (all_attendance)
--   9. Trigger functions & triggers
--  10. RPC functions (SECURITY DEFINER reporting / operations)
--  11. Row Level Security policies
--  12. Grants
--  13. Consolidation notes (provenance + corrections)
-- ============================================================================

BEGIN;

-- ============================================================================
-- 0. SCHEMA VERSION TRACKING
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.schema_version (
    version      TEXT PRIMARY KEY,
    applied_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    description  TEXT NOT NULL,
    source       TEXT
);

COMMENT ON TABLE public.schema_version IS
    'Tracks applied schema versions. One row per release of schema.sql.';

INSERT INTO public.schema_version (version, description, source)
VALUES (
    '1.0.0',
    'Initial consolidated schema (single source of truth)',
    'consolidated from supabase/migrations/* (2026-01-15 .. 2026-04-12)'
)
ON CONFLICT (version) DO NOTHING;

INSERT INTO public.schema_version (version, description, source)
VALUES (
    '1.0.1',
    'all_attendance view recreated WITH (security_invoker = true) (H-03)',
    'schema.sql v1.0.1'
)
ON CONFLICT (version) DO NOTHING;

INSERT INTO public.schema_version (version, description, source)
VALUES (
    '1.1.0',
    'Role matrix RLS (admin/sevadal_adhikari/moderator) per spec 001 R8',
    'schema.sql v1.1.0 (spec 001 R8, owner-approved)'
)
ON CONFLICT (version) DO NOTHING;

INSERT INTO public.schema_version (version, description, source)
VALUES (
    '1.1.1',
    'telegram_users dropped as unused (owner decision)',
    'schema.sql v1.1.1'
)
ON CONFLICT (version) DO NOTHING;

INSERT INTO public.schema_version (version, description, source)
VALUES (
    '1.2.0',
    'Skills-audit hardening: users RLS fix, EXECUTE lockdown, policy modernization, FK indexes',
    'schema.sql v1.2.0 (specs/002-skills-hardening)'
)
ON CONFLICT (version) DO NOTHING;

INSERT INTO public.schema_version (version, description, source)
VALUES (
    '1.3.0',
    'Live-evidence captures: zones/kshetras + sevadal_attendance_view recreated; telegram_link_codes dropped',
    'schema.sql v1.3.0 (T015, live evidence 2026-12-17)'
)
ON CONFLICT (version) DO NOTHING;;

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
-- 1. USER MANAGEMENT
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1.1 profiles — public profile, auto-created on auth signup
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id          UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
    full_name   TEXT,
    avatar_url  TEXT,
    bio         TEXT,
    phone       TEXT,
    address     TEXT,
    city        TEXT,
    state       TEXT,
    country     TEXT,
    postal_code TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- ---------------------------------------------------------------------------
-- 1.2 users — application user with role (extends auth.users)
--     [RECONSTRUCTED from app usage: src/stores/auth.ts, SignUp.vue;
--      validate against live DB — see CONSOLIDATION NOTES §13.4]
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.users (
    id         UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
    full_name  TEXT,
    email      TEXT,
    role       TEXT NOT NULL DEFAULT 'admin'
               CHECK (role IN ('admin', 'sevadal_adhikari', 'moderator')),
    unit_id    UUID,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

COMMENT ON COLUMN public.users.role IS
    'Application role: admin | sevadal_adhikari | moderator';

-- ---------------------------------------------------------------------------
-- 1.3 user_settings — per-user preferences (theme, notifications), JSONB
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_settings (
    id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id    UUID REFERENCES auth.users (id) ON DELETE CASCADE,
    settings   JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    UNIQUE (user_id)
);

-- ---------------------------------------------------------------------------
-- 1.4 notifications — in-app notifications
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
    id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id    UUID REFERENCES auth.users (id) ON DELETE CASCADE,
    type       VARCHAR(20) NOT NULL CHECK (type IN ('info', 'success', 'warning', 'error')),
    title      VARCHAR(255) NOT NULL,
    message    TEXT NOT NULL,
    read       BOOLEAN DEFAULT false,
    link       VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- ============================================================================
-- 2. ORGANISATION
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 2.1 units — Sevadal units (correct layout: id / number / name)
--     [RECONSTRUCTED from src/stores/units.ts; validate against live DB.
--      kshetra_id references a kshetra table that is NOT defined in any
--      source migration — kept as plain UUID, see CONSOLIDATION NOTES §13.5]
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.units (
    id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    number     INTEGER,
    name       TEXT,
    kshetra_id UUID,
    created_at TIMESTAMPTZ DEFAULT now()
);

COMMENT ON COLUMN public.units.kshetra_id IS
    'FK → public.kshetras (recreated 2026-12-17 from live evidence).';

-- --- 2.1 zones / kshetras (org hierarchy; reconstructed from live DB) --------
--     Live evidence 2026-12-17 (docs/audits/evidence/live-db-precheck.md):
--     exact columns captured from information_schema. The sevadal_attendance_view
--     (section 8) joins units.kshetra_id → kshetras → zones for reporting.
CREATE TABLE IF NOT EXISTS public.zones (
    id                  UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    zone_name           TEXT NOT NULL,
    zone_incharge_name  TEXT,
    contact_no          TEXT,
    created_at          TIMESTAMPTZ DEFAULT now(),
    updated_at          TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.kshetras (
    id                    UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    kshetra_name          TEXT NOT NULL,
    kshetra_incharge_name TEXT,
    contact_no            TEXT,
    zone_id               UUID REFERENCES public.zones (id),
    created_at            TIMESTAMPTZ DEFAULT now(),
    updated_at            TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_kshetras_zone_id ON public.kshetras (zone_id);

-- ============================================================================
-- 3. MEMBERS
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 3.1 sevadal_members — core member registry
--     [RECONSTRUCTED from src/types/sevadalMember.ts (24 columns) and SQL
--      usage across migrations; validate against live DB]
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sevadal_members (
    id                     UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    new_p_no               TEXT,
    full_name              TEXT NOT NULL,
    date_of_admission      DATE,
    father_name            TEXT,
    date_of_birth          DATE,
    qualification          TEXT,
    occupation             TEXT,
    address                TEXT,
    contact_no             TEXT,
    blood_group            TEXT,
    date_of_belt_badges    DATE,
    remarks                TEXT,
    date_of_enrollment     DATE,
    date_of_deletion       DATE,
    unit_id                UUID,
    gender                 TEXT,
    email                  TEXT,
    status                 TEXT NOT NULL DEFAULT 'Active'
                           CHECK (status IN ('Active', 'Inactive', 'Deleted')),
    registration_status    TEXT
                           CHECK (registration_status IN ('Registered', 'Unregistered')),
    designation            TEXT,
    group_local            TEXT CHECK (group_local IN ('Group A', 'Group B')),
    created_by             UUID,
    updated_by             UUID,
    qr_code                TEXT,
    created_at             TIMESTAMPTZ DEFAULT now(),
    updated_at             TIMESTAMPTZ DEFAULT now()
);

COMMENT ON COLUMN public.sevadal_members.registration_status IS
    'Registered (SNSD-format new_p_no) / Unregistered';

-- ============================================================================
-- 4. EVENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.events (
    event_id             UUID NOT NULL DEFAULT gen_random_uuid(),
    event_name           TEXT NOT NULL,
    event_date           DATE NOT NULL,
    location             TEXT,
    created_by           UUID DEFAULT auth.uid(),
    created_at           TIMESTAMPTZ DEFAULT now(),
    updated_at           TIMESTAMPTZ DEFAULT now(),
    remarks              TEXT,
    category             TEXT,
    participation_gender VARCHAR(10) NOT NULL DEFAULT 'both'
                         CHECK (participation_gender IN ('male', 'female', 'both')),
    CONSTRAINT events_pkey PRIMARY KEY (event_id),
    CONSTRAINT events_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users (id)
);

COMMENT ON COLUMN public.events.category IS
    'Satsang | Morning Satsang | Nari Satsang | Sevadal Training Camp | Samagam | Blood Donation Camp | Swatchata Abhiyan | Annual Satsang Program | other';

-- ============================================================================
-- 5. ATTENDANCE
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 5.1 sevadal_attendance — per-member per-event attendance
--     [RECONSTRUCTED from SQL usage across migrations; validate against live DB]
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sevadal_attendance (
    id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    event_id        UUID NOT NULL REFERENCES public.events (event_id) ON DELETE CASCADE,
    member_id       UUID NOT NULL REFERENCES public.sevadal_members (id) ON DELETE CASCADE,
    attendance_status TEXT NOT NULL DEFAULT 'Absent'
                      CHECK (attendance_status IN ('Present', 'Present on Vardi', 'Absent')),
    attendance_time TIME,
    attendance_date DATE,
    marked_by       UUID,
    updated_by      UUID,
    remarks         TEXT,
    check_in_method TEXT DEFAULT 'manual'
                      CHECK (check_in_method IN ('manual', 'qr_scan')),
    qr_scanned_at   TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT now(),
    updated_at      TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- 6. ID CARDS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.id_cards (
    id                  UUID NOT NULL DEFAULT gen_random_uuid(),
    member_id           UUID NOT NULL REFERENCES public.sevadal_members (id) ON DELETE CASCADE,
    card_number         TEXT UNIQUE NOT NULL,
    qr_code             TEXT NOT NULL,
    full_name           TEXT NOT NULL,
    new_p_no            TEXT,
    contact_no          TEXT,
    gender              TEXT,
    issue_date          DATE NOT NULL DEFAULT current_date,
    expiry_date         DATE,
    status              TEXT NOT NULL DEFAULT 'Issued',
    issued_by           UUID REFERENCES public.users (id),
    collected_date      DATE,
    collected_by        TEXT,
    collection_reason   TEXT,
    replacement_reason  TEXT,
    notes               TEXT,
    created_at          TIMESTAMPTZ DEFAULT now(),
    updated_at          TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT id_cards_pkey PRIMARY KEY (id),
    CONSTRAINT id_cards_status_check CHECK (
        status IN ('Issued', 'Active', 'Collected', 'Lost', 'Damaged', 'Expired', 'Replaced')
    ),
    CONSTRAINT check_card_number_format CHECK (
        card_number NOT LIKE '[%]' AND
        card_number NOT LIKE '%]' AND
        LENGTH(TRIM(card_number)) > 0
    )
);

CREATE TABLE IF NOT EXISTS public.id_card_transactions (
    id               UUID NOT NULL DEFAULT gen_random_uuid(),
    id_card_id       UUID NOT NULL REFERENCES public.id_cards (id) ON DELETE CASCADE,
    transaction_type TEXT NOT NULL,
    transaction_date DATE NOT NULL DEFAULT current_date,
    performed_by     UUID REFERENCES public.users (id),
    full_name        TEXT,
    new_p_no         TEXT,
    notes            TEXT,
    old_status       TEXT,
    new_status       TEXT,
    created_at       TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT id_card_transactions_pkey PRIMARY KEY (id),
    CONSTRAINT id_card_transactions_type_check CHECK (
        transaction_type IN ('Issued', 'Collected', 'Lost', 'Damaged', 'Replaced', 'Renewed', 'Reissued', 'Status Changed')
    )
);

-- One active (Issued/Active) card per member
CREATE UNIQUE INDEX IF NOT EXISTS id_cards_unique_active_card_number
    ON public.id_cards (member_id)
    WHERE status IN ('Issued', 'Active');

-- ============================================================================
-- 7. MORNING SATSANG
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.morning_satsang_duty (
    id                  UUID NOT NULL DEFAULT gen_random_uuid(),
    event_id            UUID NOT NULL REFERENCES public.events (event_id) ON DELETE CASCADE,
    duty_date           DATE NOT NULL,
    member_id           UUID NOT NULL REFERENCES public.sevadal_members (id) ON DELETE CASCADE,
    new_p_no            TEXT,
    full_name           TEXT NOT NULL,
    contact_no          TEXT,
    gender              TEXT,
    group_local         TEXT,
    registration_status TEXT,
    status              TEXT,
    created_by          UUID DEFAULT auth.uid() REFERENCES public.users (id),
    created_at          TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT morning_satsang_duty_pkey PRIMARY KEY (id),
    CONSTRAINT morning_satsang_duty_member_date_unique UNIQUE (duty_date, member_id)
);

CREATE INDEX IF NOT EXISTS idx_morning_duty_date      ON public.morning_satsang_duty (duty_date);
CREATE INDEX IF NOT EXISTS idx_morning_duty_member_id ON public.morning_satsang_duty (member_id);
CREATE INDEX IF NOT EXISTS idx_morning_duty_event_id  ON public.morning_satsang_duty (event_id);

CREATE TABLE IF NOT EXISTS public.morning_satsang_attendance (
    id              UUID NOT NULL DEFAULT gen_random_uuid(),
    member_id       UUID NOT NULL REFERENCES public.sevadal_members (id) ON DELETE CASCADE,
    attendance_date DATE NOT NULL,
    attendance_status TEXT NOT NULL,
    remarks         TEXT,
    created_at      TIMESTAMPTZ DEFAULT now(),
    marked_by       UUID DEFAULT auth.uid(),
    event_id        UUID NOT NULL REFERENCES public.events (event_id) ON DELETE CASCADE,
    attendance_time TIME,
    updated_at      TIMESTAMPTZ,
    updated_by      UUID,
    absent_reason   TEXT,
    check_in_method TEXT DEFAULT 'manual',
    qr_scanned_at   TIMESTAMPTZ,
    CONSTRAINT morning_satsang_attendance_pkey PRIMARY KEY (id),
    CONSTRAINT morning_satsang_attendance_member_event_unique UNIQUE (member_id, event_id),
    CONSTRAINT morning_satsang_attendance_status_check CHECK (
        attendance_status IN ('Present on Vardi', 'Present', 'Absent')
    ),
    CONSTRAINT morning_satsang_attendance_check_in_check CHECK (
        check_in_method IN ('manual', 'qr_scan')
    )
);

CREATE INDEX IF NOT EXISTS idx_morning_attendance_event_id ON public.morning_satsang_attendance (event_id);
CREATE INDEX IF NOT EXISTS idx_morning_attendance_member_id ON public.morning_satsang_attendance (member_id);
CREATE INDEX IF NOT EXISTS idx_morning_attendance_date ON public.morning_satsang_attendance (attendance_date);

-- ============================================================================
-- 8. VIEWS
-- ============================================================================

-- security_invoker (H-03): readers are subject to the underlying tables' RLS
-- instead of the view owner's bypass rights. Behaviour is unchanged for the
-- app (authenticated users may select all rows of both tables anyway).
-- ---------------------------------------------------------------------------
-- 8.1 sevadal_attendance_view — flattened attendance for reporting
--     Columns match BOTH app contracts: the typed one (src/types/database.ts
--     + reportingService) and the untyped cast in AttendanceReport.vue
--     (AttendanceViewRecord — selects '*' and filters event_id; member_name
--     is a compat alias of full_name). Recreated 2026-12-17 (the live DB
--     never had this view — pg_class sweep; report screens were failing).
--     security_invoker (H-03).
-- ---------------------------------------------------------------------------
DROP VIEW IF EXISTS public.sevadal_attendance_view;
CREATE VIEW public.sevadal_attendance_view
WITH (security_invoker = true)
AS
SELECT
    sa.event_id                  AS event_id,
    sm.id                        AS member_id,
    sm.full_name                 AS full_name,
    sm.full_name                 AS member_name,
    COALESCE(sm.gender, '')      AS gender,
    COALESCE(z.zone_name, '')    AS zone,
    COALESCE(k.kshetra_name, '') AS kshetra,
    COALESCE(u.name, '')         AS unit,
    e.event_name                 AS event_name,
    e.event_date                 AS event_date,
    sa.attendance_status         AS status,
    sa.attendance_time           AS attendance_time,
    COALESCE(sa.remarks, '')     AS notes
FROM public.sevadal_attendance sa
JOIN public.sevadal_members sm ON sm.id = sa.member_id
JOIN public.events e           ON e.event_id = sa.event_id
LEFT JOIN public.units u       ON u.id = sm.unit_id
LEFT JOIN public.kshetras k    ON k.id = u.kshetra_id
LEFT JOIN public.zones z       ON z.id = k.zone_id;

GRANT SELECT ON public.sevadal_attendance_view TO authenticated;
REVOKE ALL ON public.sevadal_attendance_view FROM anon;

DROP VIEW IF EXISTS public.all_attendance;
CREATE VIEW public.all_attendance
WITH (security_invoker = true) AS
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

COMMENT ON VIEW public.all_attendance IS
    'Union of morning satsang and event (sevadal) attendance for analytics.';

-- ============================================================================
-- 9. TRIGGER FUNCTIONS & TRIGGERS
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 9.1 updated_at maintenance
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc', now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_user_settings_updated_at ON public.user_settings;
CREATE TRIGGER update_user_settings_updated_at
    BEFORE UPDATE ON public.user_settings
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_notifications_updated_at ON public.notifications;
CREATE TRIGGER update_notifications_updated_at
    BEFORE UPDATE ON public.notifications
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS on_profile_updated ON public.profiles;
CREATE TRIGGER on_profile_updated
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ---------------------------------------------------------------------------
-- 9.2 handle_new_user — auto-create profile on auth signup
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, avatar_url)
    VALUES (
        NEW.id,
        NEW.raw_user_meta_data->>'full_name',
        NEW.raw_user_meta_data->>'avatar_url'
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 9.3 sync_member_data_to_card — copy member data into new ID cards
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.sync_member_data_to_card()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE public.id_cards SET
            card_number  = COALESCE(NEW.card_number, m.new_p_no, 'CARD-' || EXTRACT(EPOCH FROM NOW())::text),
            full_name    = m.full_name,
            new_p_no     = m.new_p_no,
            contact_no   = m.contact_no,
            gender       = m.gender,
            collected_by = m.full_name
        FROM public.sevadal_members m
        WHERE m.id = NEW.member_id
          AND public.id_cards.id = NEW.id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS trigger_sync_member_data ON public.id_cards;
CREATE TRIGGER trigger_sync_member_data
    AFTER INSERT ON public.id_cards
    FOR EACH ROW EXECUTE FUNCTION public.sync_member_data_to_card();

-- ---------------------------------------------------------------------------
-- 9.4 ID card validation & transaction triggers
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.validate_id_card_issuance()
RETURNS TRIGGER AS $$
DECLARE
    latest_card RECORD;
    current_status TEXT;
BEGIN
    SELECT * INTO latest_card
    FROM public.id_cards
    WHERE member_id = NEW.member_id
    ORDER BY created_at DESC
    LIMIT 1;

    IF FOUND THEN
        current_status := latest_card.status;
        IF current_status IN ('Issued', 'Active') THEN
            RAISE EXCEPTION 'Cannot issue new card. Member % already has a card with status: %',
                NEW.member_id, current_status
            USING HINT = 'Please collect the existing card first before issuing a new one.';
        END IF;
        IF current_status NOT IN ('Collected', 'Lost', 'Damaged', 'Expired', 'Replaced') THEN
            RAISE EXCEPTION 'Cannot issue card. Current card status (%) does not allow new issuance', current_status
            USING HINT = 'Card status must be one of: Collected, Lost, Damaged, Expired, Replaced';
        END IF;
    END IF;

    IF NEW.card_number LIKE '[%]' OR NEW.card_number LIKE '%]' THEN
        RAISE EXCEPTION 'Card number cannot be stored as JSON array. Found: %', NEW.card_number
        USING HINT = 'Card number must be plain text, not JSON format like ["SNSD123"].';
    END IF;

    IF NEW.issue_date IS NULL THEN
        NEW.issue_date := CURRENT_DATE;
    END IF;
    IF NEW.status IS NULL THEN
        NEW.status := 'Issued';
    END IF;
    NEW.created_at := NOW();
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE OR REPLACE FUNCTION public.validate_id_card_collection()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.status NOT IN ('Issued', 'Active') THEN
        RAISE EXCEPTION 'Cannot collect card with status: %', OLD.status
        USING HINT = 'Only cards with status Issued or Active can be collected.';
    END IF;
    IF NEW.collected_by IS NULL OR TRIM(NEW.collected_by) = '' THEN
        RAISE EXCEPTION 'Collected by is required when collecting a card'
        USING HINT = 'Please specify who collected the card.';
    END IF;
    IF NEW.collected_date IS NULL THEN
        NEW.collected_date := CURRENT_DATE;
    END IF;
    NEW.status := 'Collected';
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE OR REPLACE FUNCTION public.validate_id_card_status_transition()
RETURNS TRIGGER AS $$
DECLARE
    old_status TEXT;
    new_status TEXT;
    active_cards_count INTEGER;
BEGIN
    old_status := OLD.status;
    new_status := NEW.status;
    IF old_status = new_status THEN
        RETURN NEW;
    END IF;

    IF old_status = 'Issued' AND new_status NOT IN ('Issued', 'Collected') THEN
        RAISE EXCEPTION 'Invalid status transition from % to %', old_status, new_status
        USING HINT = 'From Issued status, you can only transition to: Collected, or remain Issued';
    END IF;
    IF old_status = 'Active' AND new_status NOT IN ('Active', 'Collected', 'Lost', 'Damaged', 'Expired') THEN
        RAISE EXCEPTION 'Invalid status transition from % to %', old_status, new_status
        USING HINT = 'From Active status, you can only transition to: Collected, Lost, Damaged, Expired, or remain Active';
    END IF;
    IF old_status IN ('Lost', 'Damaged') AND new_status NOT IN ('Lost', 'Damaged', 'Replaced') THEN
        RAISE EXCEPTION 'Invalid status transition from % to %', old_status, new_status
        USING HINT = 'From Lost or Damaged status, you can only transition to: Replaced or remain in current status';
    END IF;
    IF old_status = 'Collected' AND new_status = 'Issued' THEN
        SELECT COUNT(*) INTO active_cards_count
        FROM public.id_cards
        WHERE member_id = NEW.member_id
          AND status IN ('Issued', 'Active')
          AND id != NEW.id;
        IF active_cards_count > 0 THEN
            RAISE EXCEPTION 'Cannot re-issue card. Member already has another active card'
            USING HINT = 'Member can only have one Issued or Active card at a time';
        END IF;
    END IF;
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE OR REPLACE FUNCTION public.create_id_card_transaction()
RETURNS TRIGGER AS $$
DECLARE
    v_transaction_type TEXT;
    v_old_status TEXT;
    v_new_status TEXT;
    v_performed_by UUID;
    existing_transaction RECORD;
BEGIN
    IF TG_OP = 'UPDATE' AND OLD.status = NEW.status THEN
        RETURN NEW;
    END IF;

    IF TG_OP = 'INSERT' THEN
        v_transaction_type := 'Issued';
        v_old_status := NULL;
        v_new_status := NEW.status;
        v_performed_by := NEW.issued_by;
    ELSIF TG_OP = 'UPDATE' THEN
        v_old_status := OLD.status;
        v_new_status := NEW.status;
        v_performed_by := NEW.issued_by;
        IF v_old_status = 'Issued' AND v_new_status = 'Collected' THEN
            v_transaction_type := 'Collected';
        ELSIF v_old_status = 'Collected' AND v_new_status = 'Issued' THEN
            v_transaction_type := 'Reissued';
        ELSIF v_old_status = 'Active' AND v_new_status IN ('Lost', 'Damaged', 'Expired') THEN
            v_transaction_type := v_new_status;
        ELSIF v_old_status IN ('Lost', 'Damaged') AND v_new_status = 'Replaced' THEN
            v_transaction_type := 'Replaced';
        ELSE
            v_transaction_type := 'Status Changed';
        END IF;
    ELSE
        RETURN NEW;
    END IF;

    SELECT * INTO existing_transaction
    FROM public.id_card_transactions
    WHERE id_card_id = COALESCE(NEW.id, OLD.id)
      AND old_status IS NOT DISTINCT FROM v_old_status
      AND new_status = v_new_status
      AND transaction_type = v_transaction_type
      AND DATE(transaction_date) = CURRENT_DATE
    ORDER BY transaction_date DESC
    LIMIT 1;

    IF FOUND THEN
        RETURN NEW;
    END IF;

    INSERT INTO public.id_card_transactions (
        id_card_id, transaction_type, old_status, new_status,
        performed_by, transaction_date
    ) VALUES (
        COALESCE(NEW.id, OLD.id), v_transaction_type, v_old_status, v_new_status,
        v_performed_by, NOW()
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE OR REPLACE FUNCTION public.handle_reissue_logic()
RETURNS TRIGGER AS $$
DECLARE
    collected_card RECORD;
BEGIN
    SELECT * INTO collected_card
    FROM public.id_cards
    WHERE member_id = NEW.member_id
      AND status = 'Collected'
    ORDER BY created_at DESC
    LIMIT 1;

    IF FOUND THEN
        IF TRIM(NEW.card_number) = TRIM(collected_card.card_number) THEN
            RAISE EXCEPTION 'Reissue detected. Use the reissue_collected_card function or update the existing collected card (ID: %) instead of creating a new card.',
                collected_card.id
            USING HINT = 'Card reissue should be done by updating the existing collected card, not creating a new one.';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS trigger_handle_reissue_logic ON public.id_cards;
CREATE TRIGGER trigger_handle_reissue_logic
    BEFORE INSERT ON public.id_cards
    FOR EACH ROW EXECUTE FUNCTION public.handle_reissue_logic();

DROP TRIGGER IF EXISTS trigger_validate_id_card_issuance ON public.id_cards;
CREATE TRIGGER trigger_validate_id_card_issuance
    BEFORE INSERT ON public.id_cards
    FOR EACH ROW EXECUTE FUNCTION public.validate_id_card_issuance();

DROP TRIGGER IF EXISTS trigger_validate_id_card_collection ON public.id_cards;
CREATE TRIGGER trigger_validate_id_card_collection
    BEFORE UPDATE ON public.id_cards
    FOR EACH ROW
    WHEN (OLD.status IN ('Issued', 'Active') AND NEW.status = 'Collected')
    EXECUTE FUNCTION public.validate_id_card_collection();

DROP TRIGGER IF EXISTS trigger_validate_status_transition ON public.id_cards;
CREATE TRIGGER trigger_validate_status_transition
    BEFORE UPDATE ON public.id_cards
    FOR EACH ROW EXECUTE FUNCTION public.validate_id_card_status_transition();

DROP TRIGGER IF EXISTS trigger_create_transaction ON public.id_cards;
CREATE TRIGGER trigger_create_transaction
    AFTER INSERT OR UPDATE ON public.id_cards
    FOR EACH ROW EXECUTE FUNCTION public.create_id_card_transaction();

-- ---------------------------------------------------------------------------
-- 9.5 Morning Satsang metadata trigger
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_morning_satsang_attendance_metadata()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trigger_set_morning_attendance_metadata ON public.morning_satsang_attendance;
CREATE TRIGGER trigger_set_morning_attendance_metadata
    BEFORE INSERT OR UPDATE ON public.morning_satsang_attendance
    FOR EACH ROW EXECUTE FUNCTION public.set_morning_satsang_attendance_metadata();

-- ============================================================================
-- 10. RPC FUNCTIONS
--     All operational/reporting RPCs. Bodies are the DEFINITIVE final
--     versions chosen during consolidation (see §13 for provenance).
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 10.0 Role helpers (used by RLS + RPC authorization)
--     Role matrix (owner-approved 2026-12-16, spec 001 R8):
--       admin            -> full CRUD everywhere
--       sevadal_adhikari -> manage events / members / attendance / id cards /
--                            morning duty  (manage = SELECT+INSERT+UPDATE+DELETE)
--       moderator        -> mark attendance (events + morning), read everything
--       all roles        -> read everything (authenticated)
--     Role source of truth: public.users.role (admin | sevadal_adhikari |
--     moderator). The is_sevadal_adhikari() helper also honours the app-side
--     signal profiles.designation = 'Sevadal Adhikari'.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
    SELECT COALESCE(
        (SELECT role = 'admin' FROM public.users WHERE id = auth.uid()),
        false
    );
$$;

CREATE OR REPLACE FUNCTION public.is_sevadal_adhikari()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
    SELECT COALESCE(
        (SELECT role = 'sevadal_adhikari' FROM public.users WHERE id = auth.uid()),
        false
    );
$$;

CREATE OR REPLACE FUNCTION public.is_moderator()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
    SELECT COALESCE(
        (SELECT role = 'moderator' FROM public.users WHERE id = auth.uid()),
        false
    );
$$;

-- manage = admin or sevadal_adhikari (CRUD on core tables)
CREATE OR REPLACE FUNCTION public.can_manage_core()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
    SELECT public.is_admin() OR public.is_sevadal_adhikari();
$$;

-- mark attendance = manage roles + moderator
CREATE OR REPLACE FUNCTION public.can_mark_attendance()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
    SELECT public.can_manage_core() OR public.is_moderator();
$$;

-- Matrix-conformant aliases (kept for existing RPCs/policies)
CREATE OR REPLACE FUNCTION public.morning_satsang_can_assign()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
    SELECT public.can_manage_core();
$$;

CREATE OR REPLACE FUNCTION public.morning_satsang_can_mark()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
    SELECT public.can_mark_attendance();
$$;

-- ---------------------------------------------------------------------------
-- 10.1 get_event_attendance — attendance list for one event
--     NOTE: not called by the app (superseded by get_event_attendance_data /
--     get_event_attendance_simple). Kept for API compatibility; tracked for
--     a keep-or-prune decision in IMPROVEMENT_PLAN.md backlog.
-- ---------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.get_event_attendance(UUID, TEXT);
CREATE FUNCTION public.get_event_attendance(
    p_event_id UUID,
    p_gender   TEXT DEFAULT NULL
)
RETURNS TABLE (
    member_id UUID, full_name TEXT, gender TEXT, designation TEXT,
    group_local TEXT, attendance_status TEXT, attendance_time TIME,
    attendance_date DATE, id UUID, marked_by UUID, updated_by UUID,
    event_id UUID, remarks TEXT
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT
        sm.id, sm.full_name, sm.gender,
        COALESCE(sm.designation, ''),
        COALESCE(sm.group_local, ''),
        COALESCE(sa.attendance_status, 'Absent'),
        sa.attendance_time, sa.attendance_date, sa.id, sa.marked_by,
        sa.updated_by, sa.event_id, sa.remarks
    FROM public.sevadal_members sm
    LEFT JOIN public.sevadal_attendance sa
        ON sm.id = sa.member_id AND sa.event_id = p_event_id
    WHERE sm.status = 'Active'
      AND (p_gender IS NULL OR sm.gender = p_gender)
    ORDER BY sm.full_name;
END;
$$;

-- ---------------------------------------------------------------------------
-- 10.2 list_attendance_records
-- ---------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.list_attendance_records(TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER);
CREATE OR REPLACE FUNCTION public.list_attendance_records(
    p_date_filter   TEXT DEFAULT NULL,
    p_status_filter TEXT DEFAULT NULL,
    p_gender_filter TEXT DEFAULT NULL,
    p_sort_column   TEXT DEFAULT 'event_date',
    p_limit         INTEGER DEFAULT 1000,
    p_offset        INTEGER DEFAULT 0
)
RETURNS TABLE (
    event_id UUID, event_name TEXT, full_name TEXT, gender TEXT,
    status TEXT, event_date TEXT, attendance_time TEXT
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT
        sa.event_id::UUID,
        e.event_name::TEXT,
        sm.full_name::TEXT,
        sm.gender::TEXT,
        COALESCE(sa.attendance_status, 'Absent')::TEXT,
        TO_CHAR(sa.attendance_date, 'DD Mon YYYY')::TEXT,
        CASE WHEN sa.attendance_time IS NOT NULL
             THEN TO_CHAR(sa.attendance_time, 'HH24:MI') ELSE NULL END::TEXT
    FROM public.sevadal_attendance sa
    INNER JOIN public.events e ON sa.event_id = e.event_id
    INNER JOIN public.sevadal_members sm ON sa.member_id = sm.id
    WHERE (p_date_filter IS NULL OR sa.attendance_date::TEXT = p_date_filter)
      AND (p_status_filter IS NULL OR sa.attendance_status = p_status_filter)
      AND (p_gender_filter IS NULL OR sm.gender = p_gender_filter)
    ORDER BY
        CASE
            WHEN p_sort_column = 'event_date' THEN sa.attendance_date
            WHEN p_sort_column = 'full_name'  THEN sm.full_name
            WHEN p_sort_column = 'event_name' THEN e.event_name
            ELSE sa.attendance_date
        END DESC,
        sm.full_name ASC
    LIMIT p_limit OFFSET p_offset;
END;
$$;

-- ---------------------------------------------------------------------------
-- 10.3 list_events_enriched
-- ---------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.list_events_enriched(TEXT, TEXT, INTEGER, INTEGER);
CREATE OR REPLACE FUNCTION public.list_events_enriched(
    p_search          TEXT DEFAULT NULL,
    p_category_filter TEXT DEFAULT NULL,
    p_limit           INTEGER DEFAULT 50,
    p_offset          INTEGER DEFAULT 0
)
RETURNS TABLE (
    event_id UUID, event_name TEXT, event_date DATE, location TEXT,
    category TEXT, participation_gender TEXT, total_attendance INTEGER,
    present_count INTEGER, absent_count INTEGER, attendance_rate NUMERIC,
    created_by UUID, created_at TIMESTAMPTZ, updated_at TIMESTAMPTZ, remarks TEXT
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT
        e.event_id, e.event_name, e.event_date::DATE, e.location,
        e.category, e.participation_gender,
        COALESCE(COUNT(DISTINCT sa.member_id), 0)::INTEGER,
        COALESCE(COUNT(DISTINCT CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN sa.member_id END), 0)::INTEGER,
        COALESCE(COUNT(DISTINCT CASE WHEN sa.attendance_status = 'Absent' THEN sa.member_id END), 0)::INTEGER,
        CASE
            WHEN COUNT(DISTINCT sa.member_id) > 0 THEN
                ROUND((COUNT(DISTINCT CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN sa.member_id END)::NUMERIC
                     / COUNT(DISTINCT sa.member_id)) * 100, 2)
            ELSE 0
        END,
        e.created_by, e.created_at, e.updated_at, e.remarks
    FROM public.events e
    LEFT JOIN public.sevadal_attendance sa ON sa.event_id = e.event_id
    WHERE (p_search IS NULL OR
           LOWER(e.event_name) LIKE LOWER('%' || p_search || '%') OR
           LOWER(e.location)  LIKE LOWER('%' || p_search || '%') OR
           LOWER(e.remarks)   LIKE LOWER('%' || p_search || '%'))
      AND (p_category_filter IS NULL OR e.category = p_category_filter)
    GROUP BY e.event_id, e.event_name, e.event_date, e.location, e.category,
             e.participation_gender, e.created_by, e.created_at, e.updated_at, e.remarks
    ORDER BY e.event_date DESC
    LIMIT p_limit OFFSET p_offset;
END;
$$;

-- ---------------------------------------------------------------------------
-- 10.4 get_event_attendance_data — event attendance report (JSON)
--     DEFINITIVE version: "simplified unit stats" (2026-01-20). Uses the
--     real units columns (id/number/name) and lowercase gender values.
--     ⚠ The 2026-01-21 and undated variants were EXCLUDED (wrong units
--     layout / broken SQL) — see §13.2.
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- 10.5 get_event_attendance_simple (definitive: 2026-03-15)
-- ---------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.get_event_attendance_simple(UUID, TEXT);
CREATE OR REPLACE FUNCTION public.get_event_attendance_simple(
    p_event_id UUID,
    p_gender   TEXT DEFAULT NULL
)
RETURNS TABLE (
    member_id UUID, full_name TEXT, gender TEXT, designation TEXT,
    group_local TEXT, unit_id UUID, unit_name TEXT, unit_number INTEGER,
    status TEXT, attendance_time TEXT, id UUID, marked_by UUID,
    updated_by UUID, remarks TEXT
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT
        sm.id::UUID, sm.full_name::TEXT, sm.gender::TEXT,
        COALESCE(sm.designation, '')::TEXT,
        COALESCE(sm.group_local, '')::TEXT,
        sm.unit_id::UUID,
        COALESCE(u.name, '')::TEXT,
        COALESCE(u.number, 0)::INTEGER,
        COALESCE(sa.attendance_status, 'Absent')::TEXT,
        CASE WHEN sa.attendance_time IS NOT NULL
             THEN TO_CHAR(sa.attendance_time, 'HH24:MI') ELSE NULL END::TEXT,
        sa.id::UUID, sa.marked_by::UUID, sa.updated_by::UUID,
        COALESCE(sa.remarks, '')::TEXT
    FROM public.sevadal_members sm
    LEFT JOIN public.sevadal_attendance sa ON sm.id = sa.member_id AND sa.event_id = p_event_id
    LEFT JOIN public.units u ON sm.unit_id = u.id
    WHERE sm.status = 'Active'
      AND (p_gender IS NULL OR LOWER(sm.gender) = LOWER(p_gender))
    ORDER BY u.number, sm.full_name;
END;
$$;

-- ---------------------------------------------------------------------------
-- 10.6 get_event_attendance_with_units
--     ⚠ CORRECTED during consolidation: the original joined a units layout
--     (unit_id/unit_number/unit_name) that does not exist; rewritten against
--     the real columns (id/number/name). See §13.1.
-- ---------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.get_event_attendance_with_units(UUID, TEXT);
CREATE OR REPLACE FUNCTION public.get_event_attendance_with_units(
    p_event_id     UUID,
    p_gender_filter TEXT DEFAULT NULL
)
RETURNS TABLE (
    member_id UUID, full_name TEXT, gender TEXT, designation TEXT,
    group_local TEXT, unit_name TEXT, unit_id UUID, attendance_status TEXT,
    attendance_time TIME, attendance_date DATE, attendance_id UUID,
    marked_by UUID, updated_by UUID, event_id UUID, remarks TEXT
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT
        sm.id, sm.full_name, sm.gender,
        COALESCE(sm.designation, ''),
        COALESCE(sm.group_local, ''),
        COALESCE(u.name, ''),
        sm.unit_id,
        COALESCE(sa.attendance_status, 'Absent'),
        sa.attendance_time, sa.attendance_date, sa.id, sa.marked_by,
        sa.updated_by, sa.event_id, sa.remarks
    FROM public.sevadal_members sm
    LEFT JOIN public.sevadal_attendance sa ON sm.id = sa.member_id AND sa.event_id = p_event_id
    LEFT JOIN public.units u ON sm.unit_id = u.id
    WHERE sm.status = 'Active'
      AND (p_gender_filter IS NULL OR sm.gender = p_gender_filter)
    ORDER BY u.number, sm.full_name;
END;
$$;

-- ---------------------------------------------------------------------------
-- 10.7 get_attendance_report (definitive: 2026-04-12, excludes Morning Satsang)
-- ---------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.get_attendance_report(DATE, DATE, INTEGER, INTEGER);
CREATE OR REPLACE FUNCTION public.get_attendance_report(
    p_start_date DATE,
    p_end_date   DATE,
    p_limit      INTEGER DEFAULT 1000,
    p_offset     INTEGER DEFAULT 0
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $func$
DECLARE
    v_result JSONB;
    v_total_members INTEGER;
    v_total_events INTEGER;
BEGIN
    SELECT
        COUNT(DISTINCT e.event_id)::INTEGER,
        COUNT(DISTINCT sm.id)::INTEGER
    INTO v_total_events, v_total_members
    FROM public.events e
    CROSS JOIN public.sevadal_members sm
    WHERE e.event_date BETWEEN p_start_date AND p_end_date
      AND COALESCE(e.category, '') != 'Morning Satsang'
      AND LOWER(e.event_name) NOT LIKE '%morning satsang%'
      AND sm.status = 'Active';

    WITH event_stats AS (
        SELECT
            e.event_id, e.event_name, e.event_date, e.location,
            COUNT(DISTINCT sa.member_id) AS total_attendance,
            COUNT(DISTINCT CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN sa.member_id END) AS present_count,
            COUNT(DISTINCT CASE WHEN sa.attendance_status = 'Absent' THEN sa.member_id END) AS absent_count
        FROM public.events e
        LEFT JOIN public.sevadal_attendance sa ON sa.event_id = e.event_id
        WHERE e.event_date BETWEEN p_start_date AND p_end_date
          AND COALESCE(e.category, '') != 'Morning Satsang'
          AND LOWER(e.event_name) NOT LIKE '%morning satsang%'
        GROUP BY e.event_id, e.event_name, e.event_date, e.location
    ),
    member_attendance_counts AS (
        SELECT
            sm.id AS member_id, sm.full_name, sm.gender, sm.designation, sm.group_local,
            sm.date_of_admission, sm.date_of_belt_badges, sm.date_of_enrollment,
            COUNT(CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN 1 END) AS present_count,
            COUNT(CASE WHEN sa.attendance_status = 'Present on Vardi' THEN 1 END) AS present_on_vardi_count,
            COUNT(CASE WHEN sa.attendance_status = 'Absent' THEN 1 END) AS absent_count
        FROM public.sevadal_members sm
        LEFT JOIN public.sevadal_attendance sa
            ON sa.member_id = sm.id
            AND sa.attendance_date BETWEEN p_start_date AND p_end_date
            AND sa.event_id IN (
                SELECT event_id FROM public.events
                WHERE event_date BETWEEN p_start_date AND p_end_date
                  AND COALESCE(category, '') != 'Morning Satsang'
                  AND LOWER(event_name) NOT LIKE '%morning satsang%'
            )
        WHERE sm.status = 'Active'
        GROUP BY sm.id, sm.full_name, sm.gender, sm.designation, sm.group_local,
                 sm.date_of_admission, sm.date_of_belt_badges, sm.date_of_enrollment
    ),
    member_attendance_details AS (
        SELECT
            mac.member_id,
            jsonb_agg(
                jsonb_build_object(
                    'event_id', e.event_id, 'event_name', e.event_name,
                    'event_date', e.event_date,
                    'attendance_status', COALESCE(sa.attendance_status, 'Absent'),
                    'attendance_time', sa.attendance_time, 'remarks', sa.remarks
                ) ORDER BY e.event_date DESC
            ) AS attendance_details
        FROM member_attendance_counts mac
        CROSS JOIN public.events e
        LEFT JOIN public.sevadal_attendance sa ON sa.event_id = e.event_id AND sa.member_id = mac.member_id
        WHERE e.event_date BETWEEN p_start_date AND p_end_date
          AND COALESCE(e.category, '') != 'Morning Satsang'
          AND LOWER(e.event_name) NOT LIKE '%morning satsang%'
        GROUP BY mac.member_id
    )
    SELECT jsonb_build_object(
        'summary', jsonb_build_object(
            'total_events', v_total_events, 'total_members', v_total_members,
            'date_range', jsonb_build_object('start', p_start_date, 'end', p_end_date)
        ),
        'events', (
            SELECT jsonb_agg(jsonb_build_object(
                'event_id', event_id, 'event_name', event_name, 'event_date', event_date,
                'location', location, 'total_attendance', total_attendance,
                'present_count', present_count, 'absent_count', absent_count
            ) ORDER BY event_date DESC) FROM event_stats
        ),
        'member_stats', (
            SELECT jsonb_agg(jsonb_build_object(
                'member_id', mac.member_id, 'full_name', mac.full_name, 'gender', mac.gender,
                'designation', mac.designation, 'group_local', mac.group_local,
                'date_of_admission', mac.date_of_admission,
                'date_of_belt_badges', mac.date_of_belt_badges,
                'date_of_enrollment', mac.date_of_enrollment,
                'present_count', mac.present_count,
                'present_on_vardi_count', mac.present_on_vardi_count,
                'absent_count', mac.absent_count, 'total_events', v_total_events,
                'attendance_percentage', CASE WHEN v_total_events > 0
                    THEN ROUND((mac.present_count::NUMERIC / v_total_events) * 100, 2) ELSE 0 END,
                'attendance_details', COALESCE(mad.attendance_details, '[]'::jsonb)
            ))
            FROM (
                SELECT mac.member_id, mac.full_name, mac.gender, mac.designation, mac.group_local,
                       mac.date_of_admission, mac.date_of_belt_badges, mac.date_of_enrollment,
                       mac.present_count, mac.present_on_vardi_count, mac.absent_count
                FROM member_attendance_counts mac
                ORDER BY mac.full_name LIMIT p_limit OFFSET p_offset
            ) mac
            LEFT JOIN member_attendance_details mad ON mac.member_id = mad.member_id
        ),
        'pagination', jsonb_build_object('limit', p_limit, 'offset', p_offset, 'total_members', v_total_members)
    ) INTO v_result;

    RETURN v_result;
END;
$func$;

-- ---------------------------------------------------------------------------
-- 10.8 get_dashboard_stats
-- ---------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.get_dashboard_stats();
CREATE OR REPLACE FUNCTION public.get_dashboard_stats()
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
    v_now TIMESTAMPTZ := NOW();
    v_today DATE := CURRENT_DATE;
    v_last_month_start DATE := (DATE_TRUNC('month', v_now) - INTERVAL '1 month')::DATE;
    v_total_members INTEGER := 0;
    v_active_members INTEGER := 0;
    v_active_male_members INTEGER := 0;
    v_active_female_members INTEGER := 0;
    v_last_month_members INTEGER := 0;
    v_total_events INTEGER := 0;
    v_events_this_month INTEGER := 0;
    v_upcoming_events INTEGER := 0;
    v_total_attendance INTEGER := 0;
    v_recent_event_id UUID;
    v_recent_event_name TEXT;
    v_recent_event_date DATE;
    v_recent_event_attendance INTEGER := 0;
    v_recent_event_male INTEGER := 0;
    v_recent_event_female INTEGER := 0;
    v_growth_percentage NUMERIC := 0;
    v_attendance_rate NUMERIC := 0;
BEGIN
    SELECT
        COUNT(*),
        COUNT(*) FILTER (WHERE status = 'Active'),
        COUNT(*) FILTER (WHERE status = 'Active' AND gender = 'male'),
        COUNT(*) FILTER (WHERE status = 'Active' AND gender = 'female'),
        COUNT(*) FILTER (WHERE created_at <= v_last_month_start)
    INTO v_total_members, v_active_members, v_active_male_members,
         v_active_female_members, v_last_month_members
    FROM public.sevadal_members;

    SELECT
        COUNT(*),
        COUNT(*) FILTER (WHERE DATE_TRUNC('month', event_date::timestamptz) = DATE_TRUNC('month', v_now)),
        COUNT(*) FILTER (WHERE event_date::date > v_today)
    INTO v_total_events, v_events_this_month, v_upcoming_events
    FROM public.events;

    SELECT COUNT(*) INTO v_total_attendance FROM public.sevadal_attendance;

    SELECT e.event_id, e.event_name, e.event_date::date
    INTO v_recent_event_id, v_recent_event_name, v_recent_event_date
    FROM public.events e
    WHERE e.event_date::date <= v_today
    ORDER BY e.event_date DESC
    LIMIT 1;

    IF v_recent_event_id IS NOT NULL THEN
        SELECT
            COUNT(*) FILTER (WHERE sa.attendance_status IN ('Present', 'Present on Vardi')),
            COUNT(*) FILTER (WHERE sa.attendance_status IN ('Present', 'Present on Vardi') AND sm.gender = 'male'),
            COUNT(*) FILTER (WHERE sa.attendance_status IN ('Present', 'Present on Vardi') AND sm.gender = 'female')
        INTO v_recent_event_attendance, v_recent_event_male, v_recent_event_female
        FROM public.sevadal_attendance sa
        JOIN public.sevadal_members sm ON sm.id = sa.member_id
        WHERE sa.event_id = v_recent_event_id;
    END IF;

    IF v_last_month_members > 0 THEN
        v_growth_percentage := ((v_total_members - v_last_month_members)::NUMERIC / v_last_month_members) * 100;
    END IF;
    IF v_total_members > 0 THEN
        v_attendance_rate := (v_recent_event_attendance::NUMERIC / v_total_members) * 100;
    END IF;

    RETURN JSONB_BUILD_OBJECT(
        'totalMembers', v_total_members,
        'activeMembers', v_active_members,
        'activeMaleMembers', v_active_male_members,
        'activeFemaleMembers', v_active_female_members,
        'growthPercentage', ROUND(v_growth_percentage::NUMERIC, 2),
        'totalEvents', v_total_events,
        'eventsThisMonth', v_events_this_month,
        'upcomingEvents', v_upcoming_events,
        'totalAttendance', v_total_attendance,
        'recentEventAttendance', v_recent_event_attendance,
        'recentEventDate', v_recent_event_date,
        'recentEventName', v_recent_event_name,
        'recentEventMaleAttendance', v_recent_event_male,
        'recentEventFemaleAttendance', v_recent_event_female,
        'attendanceRate', ROUND(v_attendance_rate::NUMERIC, 2)
    );
END;
$$;

-- ---------------------------------------------------------------------------
-- 10.9 reissue_collected_card
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reissue_collected_card(
    p_card_id        UUID,
    p_new_issue_date DATE DEFAULT CURRENT_DATE,
    p_new_expiry_date DATE DEFAULT NULL,
    p_notes          TEXT DEFAULT NULL,
    p_issued_by      UUID DEFAULT NULL
)
RETURNS TABLE (success BOOLEAN, message TEXT, card_data public.id_cards)
LANGUAGE plpgsql SET search_path = public
AS $$
DECLARE
    current_card RECORD;
    other_active_cards INTEGER;
BEGIN
    SELECT * INTO current_card FROM public.id_cards WHERE id = p_card_id;
    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'Card not found', NULL::public.id_cards;
        RETURN;
    END IF;
    IF current_card.status != 'Collected' THEN
        RETURN QUERY SELECT false, 'Card must be in Collected status to be reissued', NULL::public.id_cards;
        RETURN;
    END IF;
    SELECT COUNT(*) INTO other_active_cards
    FROM public.id_cards
    WHERE member_id = current_card.member_id
      AND status IN ('Issued', 'Active')
      AND id != p_card_id;
    IF other_active_cards > 0 THEN
        RETURN QUERY SELECT false, 'Member already has another active card', NULL::public.id_cards;
        RETURN;
    END IF;
    UPDATE public.id_cards
    SET status = 'Issued',
        issue_date = COALESCE(p_new_issue_date, CURRENT_DATE),
        expiry_date = p_new_expiry_date,
        notes = COALESCE(p_notes, 'Card reissued'),
        issued_by = p_issued_by,
        updated_at = NOW()
    WHERE id = p_card_id
    RETURNING * INTO current_card;
    RETURN QUERY SELECT true, 'Card reissued successfully', current_card;
END;
$$;

-- ---------------------------------------------------------------------------
-- 10.10 Morning Satsang RPCs
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.list_morning_members_for_assignment(
    p_gender     TEXT DEFAULT NULL,
    p_group_local TEXT DEFAULT NULL
)
RETURNS TABLE (member_id UUID, full_name TEXT, gender TEXT, group_local TEXT, last_duty_date DATE)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
    IF NOT public.morning_satsang_can_assign() THEN
        RAISE EXCEPTION 'not authorized';
    END IF;
    RETURN QUERY
    SELECT
        sm.id, sm.full_name::TEXT, sm.gender::TEXT, sm.group_local::TEXT,
        (SELECT MAX(d.duty_date) FROM public.morning_satsang_duty d WHERE d.member_id = sm.id)
    FROM public.sevadal_members sm
    WHERE sm.status = 'Active'
      AND (p_gender IS NULL OR LOWER(TRIM(sm.gender)) = LOWER(TRIM(p_gender)))
      AND (p_group_local IS NULL OR TRIM(COALESCE(sm.group_local, '')) = TRIM(p_group_local))
    ORDER BY last_duty_date ASC NULLS FIRST, sm.full_name;
END;
$$;

CREATE OR REPLACE FUNCTION public.assign_morning_vardi(
    p_date     DATE,
    p_event_id UUID,
    p_limit    INT DEFAULT 4
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
    v_inserted INT := 0;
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
        m.contact_no, m.gender, m.group_local, m.registration_status,
        m.status::TEXT, auth.uid()
    FROM public.sevadal_members m
    LEFT JOIN LATERAL (
        SELECT MAX(d.duty_date) AS last_duty
        FROM public.morning_satsang_duty d WHERE d.member_id = m.id
    ) ld ON TRUE
    WHERE m.status = 'Active'
      AND NOT EXISTS (
          SELECT 1 FROM public.morning_satsang_duty x
          WHERE x.duty_date = p_date AND x.member_id = m.id
      )
    ORDER BY ld.last_duty ASC NULLS FIRST, m.full_name
    LIMIT p_limit;
    GET DIAGNOSTICS v_inserted = ROW_COUNT;
    RETURN jsonb_build_object('success', true, 'assigned', v_inserted,
                              'duty_date', p_date, 'event_id', p_event_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.assign_morning_duty_selected(
    p_date       DATE,
    p_event_id   UUID,
    p_member_ids UUID[]
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
    v_inserted INT := 0;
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
        m.contact_no, m.gender, m.group_local, m.registration_status,
        m.status::TEXT, auth.uid()
    FROM public.sevadal_members m
    WHERE m.status = 'Active' AND m.id = ANY (p_member_ids)
    ON CONFLICT (duty_date, member_id) DO NOTHING;
    GET DIAGNOSTICS v_inserted = ROW_COUNT;
    RETURN jsonb_build_object('success', true, 'assigned', v_inserted,
                              'duty_date', p_date, 'event_id', p_event_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_morning_marking_roster(
    p_duty_date DATE,
    p_event_id  UUID
)
RETURNS TABLE (
    member_id UUID, full_name TEXT, gender TEXT, group_local TEXT,
    attendance_status TEXT, attendance_time TIME
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
    SELECT
        d.member_id, d.full_name, d.gender, d.group_local,
        a.attendance_status::TEXT, a.attendance_time
    FROM public.morning_satsang_duty d
    LEFT JOIN public.morning_satsang_attendance a
        ON a.member_id = d.member_id
        AND a.event_id = d.event_id
        AND a.attendance_date = d.duty_date
    WHERE d.duty_date = p_duty_date AND d.event_id = p_event_id
    ORDER BY d.full_name;
$$;

CREATE OR REPLACE FUNCTION public.mark_morning_attendance(p_payload JSONB)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
    rec JSONB;
    v_processed INT := 0;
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
        ) VALUES (
            (rec->>'member_id')::uuid,
            (rec->>'attendance_date')::date,
            COALESCE(rec->>'status', 'Present on Vardi'),
            (rec->>'event_id')::uuid,
            CASE
                WHEN rec ? 'attendance_time' AND rec->>'attendance_time' IS NOT NULL
                     AND rec->>'attendance_time' <> ''
                THEN (rec->>'attendance_time')::time
                ELSE (now() AT TIME ZONE 'Asia/Kolkata')::time
            END,
            auth.uid(),
            COALESCE(rec->>'check_in_method', 'manual'),
            NULLIF(rec->>'remarks', '')
        )
        ON CONFLICT (member_id, event_id) DO UPDATE SET
            attendance_date   = EXCLUDED.attendance_date,
            attendance_status = EXCLUDED.attendance_status,
            attendance_time   = EXCLUDED.attendance_time,
            remarks           = COALESCE(EXCLUDED.remarks, public.morning_satsang_attendance.remarks),
            check_in_method   = EXCLUDED.check_in_method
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

CREATE OR REPLACE FUNCTION public.get_monthly_morning_report(p_month TEXT)
RETURNS TABLE (
    member_id UUID, full_name TEXT, gender TEXT,
    total_duty BIGINT, present_count BIGINT, absent_count BIGINT,
    attendance_percentage DECIMAL(5,2)
)
LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT
        d.member_id, d.full_name,
        MAX(d.gender),
        COUNT(DISTINCT d.id)::BIGINT,
        COUNT(DISTINCT CASE WHEN a.attendance_status IN ('Present', 'Present on Vardi') THEN a.id END)::BIGINT,
        (COUNT(DISTINCT d.id) - COUNT(DISTINCT CASE
            WHEN a.attendance_status IN ('Present', 'Present on Vardi') THEN a.id END))::BIGINT,
        ROUND((COUNT(DISTINCT CASE
            WHEN a.attendance_status IN ('Present', 'Present on Vardi') THEN a.id END)::DECIMAL
            / NULLIF(COUNT(DISTINCT d.id), 0)) * 100, 2)
    FROM public.morning_satsang_duty d
    LEFT JOIN public.morning_satsang_attendance a
        ON a.member_id = d.member_id AND a.event_id = d.event_id
    WHERE DATE_TRUNC('month', d.duty_date) = DATE_TRUNC('month', p_month::date)
    GROUP BY d.member_id, d.full_name
    ORDER BY attendance_percentage DESC NULLS LAST, d.full_name ASC;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_member_morning_detail(
    p_member_id UUID,
    p_month     TEXT
)
RETURNS TABLE (
    duty_date DATE, day_of_week TEXT, status TEXT, remarks TEXT, event_name TEXT
)
LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT
        d.duty_date,
        TRIM(TO_CHAR(d.duty_date, 'Day')),
        COALESCE(a.attendance_status, 'Absent')::TEXT,
        COALESCE(a.remarks, ''),
        e.event_name
    FROM public.morning_satsang_duty d
    LEFT JOIN public.morning_satsang_attendance a
        ON a.member_id = d.member_id AND a.event_id = d.event_id
    LEFT JOIN public.events e ON e.event_id = d.event_id
    WHERE d.member_id = p_member_id
      AND DATE_TRUNC('month', d.duty_date) = DATE_TRUNC('month', p_month::date)
    ORDER BY d.duty_date ASC;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_monthly_morning_summary_stats(p_month TEXT)
RETURNS TABLE (
    total_members BIGINT, total_duties BIGINT,
    avg_attendance DECIMAL(5,2), perfect_attendance_count BIGINT
)
LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    WITH duty_stats AS (
        SELECT
            d.member_id,
            COUNT(DISTINCT d.id) AS duty_count,
            COUNT(DISTINCT CASE WHEN a.attendance_status IN ('Present', 'Present on Vardi') THEN a.id END) AS present_count
        FROM public.morning_satsang_duty d
        LEFT JOIN public.morning_satsang_attendance a
            ON a.member_id = d.member_id AND a.event_id = d.event_id
        WHERE DATE_TRUNC('month', d.duty_date) = DATE_TRUNC('month', p_month::date)
        GROUP BY d.member_id
    )
    SELECT
        COUNT(DISTINCT ds.member_id)::BIGINT,
        SUM(ds.duty_count)::BIGINT,
        ROUND(AVG(CASE WHEN ds.duty_count > 0
                       THEN (ds.present_count::DECIMAL / ds.duty_count) * 100 ELSE 0 END), 2),
        COUNT(DISTINCT CASE WHEN ds.present_count = ds.duty_count AND ds.duty_count > 0
                            THEN ds.member_id END)::BIGINT
    FROM duty_stats ds;
END;
$$;

-- ---------------------------------------------------------------------------
-- 10.11 upsert_attendance_record — captured verbatim from the live DB
--     (pg_get_functiondef, 2026-12-17). One delta vs live: `SET search_path
--     TO 'public'` added (file standard, search-path shadowing). Body and
--     signature unchanged. SECURITY INVOKER — RLS on sevadal_attendance
--     still gates who may mark (role matrix §10.0).
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- 4.x Performance indexes on FK/join columns (skills audit SB-E,
--     supabase query-missing-indexes). Report RPCs join these constantly.
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_attendance_event_id      ON public.sevadal_attendance (event_id);
CREATE INDEX IF NOT EXISTS idx_attendance_member_id     ON public.sevadal_attendance (member_id);
CREATE INDEX IF NOT EXISTS idx_attendance_marked_by     ON public.sevadal_attendance (marked_by);
CREATE INDEX IF NOT EXISTS idx_attendance_updated_by    ON public.sevadal_attendance (updated_by);
CREATE INDEX IF NOT EXISTS idx_id_cards_member_id       ON public.id_cards (member_id);
CREATE INDEX IF NOT EXISTS idx_id_cards_issued_by       ON public.id_cards (issued_by);
CREATE INDEX IF NOT EXISTS idx_id_cards_collected_by    ON public.id_cards (collected_by);
CREATE INDEX IF NOT EXISTS idx_id_card_txn_id_card_id   ON public.id_card_transactions (id_card_id);
CREATE INDEX IF NOT EXISTS idx_id_card_txn_performed_by ON public.id_card_transactions (performed_by);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id    ON public.notifications (user_id);
CREATE INDEX IF NOT EXISTS idx_user_settings_user_id    ON public.user_settings (user_id);
CREATE INDEX IF NOT EXISTS idx_users_unit_id            ON public.users (unit_id);

-- ============================================================================
-- 11. ROW LEVEL SECURITY
-- ============================================================================

-- Convergence: drop any policy on core tables whose name this file does not
-- own (orphaned policies from earlier experiments — e.g. ones referencing
-- dropped helpers like is_admin_or_adhikari()/is_privileged(), which make
-- every query on the table error). The named DROP/CREATE pairs below then
-- establish the canonical set.
DO $$
DECLARE pol record;
BEGIN
    FOR pol IN
        SELECT policyname, tablename FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename IN (
            'profiles', 'users', 'user_settings', 'notifications', 'units',
            'zones', 'kshetras', 'sevadal_members', 'events',
            'sevadal_attendance', 'id_cards', 'id_card_transactions',
            'morning_satsang_duty', 'morning_satsang_attendance')
          AND policyname NOT IN (
            'Users can view their own profile',
            'Users can update their own profile',
            'users_select_own_or_admin', 'users_manage_admin',
            'Users can view their own settings',
            'Users can insert their own settings',
            'Users can update their own settings',
            'Users can view their own notifications',
            'Users can insert their own notifications',
            'Users can update their own notifications',
            'Users can delete their own notifications',
            'units_authenticated_all',
            'zones_select_authenticated', 'zones_manage_core',
            'kshetras_select_authenticated', 'kshetras_manage_core',
            'members_select_authenticated', 'members_manage_core',
            'events_select_authenticated', 'events_manage_core',
            'attendance_select_authenticated', 'attendance_mark',
            'attendance_update_mark', 'attendance_manage_core',
            'id_cards_select_authenticated', 'id_cards_manage_core',
            'id_card_transactions_select_authenticated',
            'id_card_transactions_manage_core',
            'morning_duty_select_authenticated', 'morning_duty_write_assign_roles',
            'morning_attendance_select_authenticated',
            'morning_attendance_insert_mark', 'morning_attendance_update_mark',
            'morning_attendance_delete_assign')
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I',
                       pol.policyname, pol.tablename);
    END LOOP;
END $$;

-- Legacy helpers referenced only by those orphaned policies (live evidence
-- 2026-12-17: absent from pg_proc in public — guarded drops so a stray copy
-- cannot resurface).
DROP FUNCTION IF EXISTS public.is_admin_or_adhikari();
DROP FUNCTION IF EXISTS public.is_privileged();

-- ============================================================================

ALTER TABLE public.profiles              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.units                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sevadal_members       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sevadal_attendance    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.id_cards              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.id_card_transactions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.morning_satsang_duty  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.morning_satsang_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.zones                      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kshetras                   ENABLE ROW LEVEL SECURITY;

-- --- profiles ---------------------------------------------------------------
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
CREATE POLICY "Users can view their own profile"
    ON public.profiles FOR SELECT TO authenticated
    USING ((select auth.uid()) = id);
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
    ON public.profiles FOR UPDATE TO authenticated
    USING ((select auth.uid()) = id)
    WITH CHECK ((select auth.uid()) = id);

-- --- users (role matrix root of trust: own-row read, admin-only manage) ----
--     SECURITY FIX (skills audit SB-A): the former "users_authenticated_all"
--     FOR ALL policy let any signed-in user write users.role = 'admin'.
DROP POLICY IF EXISTS "users_authenticated_all" ON public.users;
DROP POLICY IF EXISTS "users_select_own_or_admin" ON public.users;
CREATE POLICY "users_select_own_or_admin"
    ON public.users FOR SELECT TO authenticated
    USING ((select auth.uid()) = id OR public.is_admin());
DROP POLICY IF EXISTS "users_manage_admin" ON public.users;
CREATE POLICY "users_manage_admin"
    ON public.users FOR ALL TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- --- user_settings ----------------------------------------------------------
DROP POLICY IF EXISTS "Users can view their own settings" ON public.user_settings;
CREATE POLICY "Users can view their own settings"
    ON public.user_settings FOR SELECT TO authenticated
    USING ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can insert their own settings" ON public.user_settings;
CREATE POLICY "Users can insert their own settings"
    ON public.user_settings FOR INSERT TO authenticated
    WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can update their own settings" ON public.user_settings;
CREATE POLICY "Users can update their own settings"
    ON public.user_settings FOR UPDATE TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

-- --- notifications ----------------------------------------------------------
DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
CREATE POLICY "Users can view their own notifications"
    ON public.notifications FOR SELECT TO authenticated
    USING ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can insert their own notifications" ON public.notifications;
CREATE POLICY "Users can insert their own notifications"
    ON public.notifications FOR INSERT TO authenticated
    WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can update their own notifications" ON public.notifications;
CREATE POLICY "Users can update their own notifications"
    ON public.notifications FOR UPDATE TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can delete their own notifications" ON public.notifications;
CREATE POLICY "Users can delete their own notifications"
    ON public.notifications FOR DELETE TO authenticated
    USING ((select auth.uid()) = user_id);

-- --- units (⚠ baseline: authenticated-only; see §13.7) ----------------------
DROP POLICY IF EXISTS "units_authenticated_all" ON public.units;
CREATE POLICY "units_authenticated_all"
    ON public.units FOR ALL TO authenticated
    USING ((select auth.uid()) IS NOT NULL)
    WITH CHECK ((select auth.uid()) IS NOT NULL);

-- --- zones / kshetras (role matrix: read = all; manage = admin/adhikari) ----
DROP POLICY IF EXISTS "zones_select_authenticated" ON public.zones;
CREATE POLICY "zones_select_authenticated"
    ON public.zones FOR SELECT TO authenticated
    USING ((select auth.uid()) IS NOT NULL);
DROP POLICY IF EXISTS "zones_manage_core" ON public.zones;
CREATE POLICY "zones_manage_core"
    ON public.zones FOR ALL TO authenticated
    USING (public.can_manage_core())
    WITH CHECK (public.can_manage_core());

DROP POLICY IF EXISTS "kshetras_select_authenticated" ON public.kshetras;
CREATE POLICY "kshetras_select_authenticated"
    ON public.kshetras FOR SELECT TO authenticated
    USING ((select auth.uid()) IS NOT NULL);
DROP POLICY IF EXISTS "kshetras_manage_core" ON public.kshetras;
CREATE POLICY "kshetras_manage_core"
    ON public.kshetras FOR ALL TO authenticated
    USING (public.can_manage_core())
    WITH CHECK (public.can_manage_core());

-- --- sevadal_members (role matrix §10.0: read = all; manage = admin/adhikari)
DROP POLICY IF EXISTS "members_authenticated_all" ON public.sevadal_members;
DROP POLICY IF EXISTS "members_select_authenticated" ON public.sevadal_members;
CREATE POLICY "members_select_authenticated"
    ON public.sevadal_members FOR SELECT TO authenticated
    USING ((select auth.uid()) IS NOT NULL);
DROP POLICY IF EXISTS "members_manage_core" ON public.sevadal_members;
CREATE POLICY "members_manage_core"
    ON public.sevadal_members FOR ALL
    USING (public.can_manage_core())
    WITH CHECK (public.can_manage_core());

-- --- events (role matrix §10.0: read = all; manage = admin/adhikari) --------
DROP POLICY IF EXISTS "Authenticated users can select events" ON public.events;
DROP POLICY IF EXISTS "Authenticated users can insert events" ON public.events;
DROP POLICY IF EXISTS "Authenticated users can update events" ON public.events;
DROP POLICY IF EXISTS "Authenticated users can delete events" ON public.events;
DROP POLICY IF EXISTS "events_select_authenticated" ON public.events;
CREATE POLICY "events_select_authenticated"
    ON public.events FOR SELECT TO authenticated
    USING ((select auth.uid()) IS NOT NULL);
DROP POLICY IF EXISTS "events_manage_core" ON public.events;
CREATE POLICY "events_manage_core"
    ON public.events FOR ALL
    USING (public.can_manage_core())
    WITH CHECK (public.can_manage_core());

-- --- sevadal_attendance (role matrix §10.0: mark = admin/adhikari/moderator;
--     manage (delete) = admin/adhikari; read = all) -------------------------
DROP POLICY IF EXISTS "Attendance: Select access" ON public.sevadal_attendance;
DROP POLICY IF EXISTS "Attendance: Insert access" ON public.sevadal_attendance;
DROP POLICY IF EXISTS "Attendance: Update access" ON public.sevadal_attendance;
DROP POLICY IF EXISTS "Attendance: Delete access" ON public.sevadal_attendance;
DROP POLICY IF EXISTS "attendance_select_authenticated" ON public.sevadal_attendance;
CREATE POLICY "attendance_select_authenticated"
    ON public.sevadal_attendance FOR SELECT TO authenticated
    USING ((select auth.uid()) IS NOT NULL);
DROP POLICY IF EXISTS "attendance_mark" ON public.sevadal_attendance;
CREATE POLICY "attendance_mark"
    ON public.sevadal_attendance FOR INSERT
    WITH CHECK (public.can_mark_attendance());
DROP POLICY IF EXISTS "attendance_update_mark" ON public.sevadal_attendance;
CREATE POLICY "attendance_update_mark"
    ON public.sevadal_attendance FOR UPDATE
    USING (public.can_mark_attendance())
    WITH CHECK (public.can_mark_attendance());
DROP POLICY IF EXISTS "attendance_manage_core" ON public.sevadal_attendance;
CREATE POLICY "attendance_manage_core"
    ON public.sevadal_attendance FOR DELETE
    USING (public.can_manage_core());

-- --- id_cards / id_card_transactions (role matrix §10.0: read = all;
--     manage = admin/adhikari) ---------------------------------------------
DROP POLICY IF EXISTS "Users can view ID cards" ON public.id_cards;
DROP POLICY IF EXISTS "Users can insert ID cards" ON public.id_cards;
DROP POLICY IF EXISTS "Users can update ID cards" ON public.id_cards;
DROP POLICY IF EXISTS "Users can delete ID cards" ON public.id_cards;
DROP POLICY IF EXISTS "id_cards_select_authenticated" ON public.id_cards;
CREATE POLICY "id_cards_select_authenticated"
    ON public.id_cards FOR SELECT TO authenticated
    USING ((select auth.uid()) IS NOT NULL);
DROP POLICY IF EXISTS "id_cards_manage_core" ON public.id_cards;
CREATE POLICY "id_cards_manage_core"
    ON public.id_cards FOR ALL
    USING (public.can_manage_core())
    WITH CHECK (public.can_manage_core());

DROP POLICY IF EXISTS "Users can view ID card transactions" ON public.id_card_transactions;
DROP POLICY IF EXISTS "Users can insert ID card transactions" ON public.id_card_transactions;
DROP POLICY IF EXISTS "Users can update ID card transactions" ON public.id_card_transactions;
DROP POLICY IF EXISTS "Users can delete ID card transactions" ON public.id_card_transactions;
DROP POLICY IF EXISTS "id_card_transactions_select_authenticated" ON public.id_card_transactions;
CREATE POLICY "id_card_transactions_select_authenticated"
    ON public.id_card_transactions FOR SELECT TO authenticated
    USING ((select auth.uid()) IS NOT NULL);
DROP POLICY IF EXISTS "id_card_transactions_manage_core" ON public.id_card_transactions;
CREATE POLICY "id_card_transactions_manage_core"
    ON public.id_card_transactions FOR ALL
    USING (public.can_manage_core())
    WITH CHECK (public.can_manage_core());

-- --- morning satsang --------------------------------------------------------
DROP POLICY IF EXISTS "morning_duty_select_authenticated" ON public.morning_satsang_duty;
CREATE POLICY "morning_duty_select_authenticated"
    ON public.morning_satsang_duty FOR SELECT TO authenticated
    USING ((select auth.uid()) IS NOT NULL);
DROP POLICY IF EXISTS "morning_duty_write_assign_roles" ON public.morning_satsang_duty;
CREATE POLICY "morning_duty_write_assign_roles"
    ON public.morning_satsang_duty FOR ALL
    USING (public.morning_satsang_can_assign())
    WITH CHECK (public.morning_satsang_can_assign());

DROP POLICY IF EXISTS "morning_attendance_select_authenticated" ON public.morning_satsang_attendance;
CREATE POLICY "morning_attendance_select_authenticated"
    ON public.morning_satsang_attendance FOR SELECT TO authenticated
    USING ((select auth.uid()) IS NOT NULL);
DROP POLICY IF EXISTS "morning_attendance_insert_mark" ON public.morning_satsang_attendance;
CREATE POLICY "morning_attendance_insert_mark"
    ON public.morning_satsang_attendance FOR INSERT
    WITH CHECK (public.morning_satsang_can_mark());
DROP POLICY IF EXISTS "morning_attendance_update_mark" ON public.morning_satsang_attendance;
CREATE POLICY "morning_attendance_update_mark"
    ON public.morning_satsang_attendance FOR UPDATE
    USING (public.morning_satsang_can_mark())
    WITH CHECK (public.morning_satsang_can_mark());
DROP POLICY IF EXISTS "morning_attendance_delete_assign" ON public.morning_satsang_attendance;
CREATE POLICY "morning_attendance_delete_assign"
    ON public.morning_satsang_attendance FOR DELETE
    USING (public.morning_satsang_can_assign());

-- ============================================================================
-- 12. GRANTS
--     ⚠ CORRECTION (§13.3): anonymous access to PII-bearing tables/RPCs has
--     been REMOVED. Source migrations granted SELECT on id_cards (names,
--     contact numbers, QR codes) and EXECUTE on several member-reporting RPCs
--     to the anon role; the app is fully behind authentication, so those
--     grants were unnecessary attack surface.
-- ============================================================================

REVOKE ALL ON public.id_cards             FROM anon;
REVOKE ALL ON public.id_card_transactions FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.id_cards             TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.id_card_transactions TO authenticated;

REVOKE ALL ON public.zones      FROM anon;
REVOKE ALL ON public.kshetras   FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.zones    TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.kshetras TO authenticated;

REVOKE ALL ON public.sevadal_members  FROM anon;
REVOKE ALL ON public.sevadal_attendance FROM anon;
REVOKE ALL ON public.users            FROM anon;
REVOKE ALL ON public.units            FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles             TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.users                TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_settings        TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications        TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.units                TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sevadal_members      TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.events               TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sevadal_attendance   TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.morning_satsang_duty TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.morning_satsang_attendance TO authenticated;
GRANT SELECT ON public.all_attendance TO authenticated;
GRANT SELECT ON public.schema_version TO authenticated;

-- RPC execute grants (authenticated only)
GRANT EXECUTE ON FUNCTION public.morning_satsang_can_assign()                          TO authenticated;
GRANT EXECUTE ON FUNCTION public.morning_satsang_can_mark()                            TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_event_attendance(UUID, TEXT)                      TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_attendance_records(TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_events_enriched(TEXT, TEXT, INTEGER, INTEGER)    TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_event_attendance_data(UUID, TEXT)                 TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_event_attendance_simple(UUID, TEXT)               TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_event_attendance_with_units(UUID, TEXT)           TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_attendance_report(DATE, DATE, INTEGER, INTEGER)   TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_dashboard_stats()                                 TO authenticated;
GRANT EXECUTE ON FUNCTION public.reissue_collected_card(UUID, DATE, DATE, TEXT, UUID)  TO authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_attendance_record(UUID, UUID, TEXT, TIME, DATE, TEXT, TEXT, TIMESTAMPTZ, UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_morning_members_for_assignment(TEXT, TEXT)       TO authenticated;
GRANT EXECUTE ON FUNCTION public.assign_morning_vardi(DATE, UUID, INT)                 TO authenticated;
GRANT EXECUTE ON FUNCTION public.assign_morning_duty_selected(DATE, UUID, UUID[])      TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_morning_marking_roster(DATE, UUID)                TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_morning_attendance(JSONB)                        TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_monthly_morning_report(TEXT)                      TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_member_morning_detail(UUID, TEXT)                 TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_monthly_morning_summary_stats(TEXT)               TO authenticated;

-- --- 12.2 Function EXECUTE lockdown (skills audit SB-C) ---------------------
--     Postgres grants EXECUTE to PUBLIC by default, so every SECURITY DEFINER
--     function in public was callable by anon. Only authenticated may execute;
--     trigger firing does not require EXECUTE for the invoking user.
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM anon, PUBLIC;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO authenticated;

-- --- 12.1 Removed objects (owner-verified unused) ----------------------------
-- telegram_users: unused by the app — removed by owner decision (2026-12-16).
-- Dropped so the live database converges to this file on apply. If the
-- telegram bot (future spec 003) ever proceeds, it defines its own storage
-- in that spec; nothing in this system references this table.
DROP TABLE IF EXISTS public.telegram_users;
-- telegram_link_codes: same verdict (owner decision 2026-12-17, live evidence
-- docs/audits/evidence/live-db-precheck.md) — no app code references it.
DROP TABLE IF EXISTS public.telegram_link_codes;

COMMIT;

-- Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';

-- ============================================================================
-- 13. CONSOLIDATION NOTES
-- ============================================================================
--
-- 13.1 CORRECTION — attendance INSERT policy role check
--   Original (2026-01-20) had a dead role check:
--       AND (u.role IS NOT NULL OR u.role IN ('admin', 'sevadal_adhikari', 'moderator'))
--   `x IS NOT NULL OR ...` is true for every user row, so ANY user in the
--   users table could insert attendance regardless of role. Corrected to
--       AND u.role IN ('admin', 'sevadal_adhikari', 'moderator')
--
-- 13.2 CORRECTION — get_event_attendance_data definitive version
--   Version history: 20260120 (5 rewrites, ending with "simplified_unit_stats"
--   against the real units(id/number/name) layout) → 20260121 redefined the
--   function against a units(unit_id/unit_number/unit_name) layout that does
--   not exist and with 'Male'/'Female' capitalisation inconsistent with the
--   rest of the schema → the undated get_event_attendance_data.sql tried to
--   redefine it again but contains a SQL syntax error (a stray DECLARE block
--   after the function's closing dollar-quote) and would fail if executed. This file
--   pins the 2026-01-20 "simplified" definition, repaired for GROUP BY
--   correctness exactly as that migration left it.
--
-- 13.3 CORRECTION — anonymous grants removed
--   Source migrations granted SELECT on id_cards/id_card_transactions and
--   EXECUTE on member-reporting RPCs to `anon`. Those expose member PII
--   (names, contact numbers, QR codes) to unauthenticated clients. All such
--   grants are revoked here (see §12).
--
-- 13.4 RECONSTRUCTED TABLES (validate against the live database)
--   users, units, sevadal_members, sevadal_attendance predate the migrations
--   folder (the 2026-01-15 consolidation assumes they exist). Their DDL here
--   is reconstructed from TypeScript types and SQL usage. Verify with e.g.
--       SELECT * FROM information_schema.columns
--       WHERE table_name IN ('users','units','sevadal_members','sevadal_attendance');
--   and diff against this file.
--
-- 13.5 MISSING OBJECTS
--   * kshetras/zones — RESOLVED 2026-12-17: recreated here (§2.1) from live
--     column evidence; sevadal_attendance_view (§8.1) joins them.
--   * telegram_users table — REMOVED as unused (owner decision 2026-12-16).
--     Not referenced by any app code; dropped by §12.1 on apply. Future
--     telegram-bot work (spec 002) must define its own storage.
--   * sevadal_attendance_view — RESOLVED 2026-12-17: it never existed in the
--     live DB either (pg_class sweep) — the app's report screens were failing.
--     Recreated here (§8.1) from the app contract (reportingService.ts /
--     AttendanceReport.vue).
--
-- 13.6 MISSING FUNCTIONS (live-only — capture during T015)
--   * upsert_attendance_record(...) is called by the app
--     (rpc('upsert_attendance_record')) but is not defined in any migration —
--     it lives only in the live DB. Capture with
--     \df+ public.upsert_attendance_record and commit it here.
--   * sync_user_role() does NOT exist anywhere (live evidence 2026-12-16:
--     absent from pg_proc and no role-sync trigger). Earlier docs calling it
--     "live-only" were wrong. How users rows/roles get provisioned is now the
--     open question — handle_new_user's LIVE body must be captured (probe C);
--     this file's handle_new_user creates only a profiles row.
--
-- 13.7 RLS BASELINE for legacy tables
--   RLS state of users/units/sevadal_members/sevadal_attendance on the live
--   DB is unknown (they were created outside migrations). This file enables
--   RLS with an authenticated-only baseline policy. Role-based tightening
--   (e.g. only admin may delete members) is tracked in IMPROVEMENT_PLAN.md.
--
-- 13.8 SOURCE MIGRATION MAPPING (former supabase/migrations/)
--   20260115_consolidated_database_schema.sql ......... §1-§6, §9.1-9.3, §10.1, §10.2, §10.3, §10.8
--   20260120_clean_unit_stats.sql ..................... superseded by simplified_unit_stats
--   20260120_consolidated_attendance_fixes.sql ........ §10.2, §10.3 (final), §11 attendance RLS
--   20260120_final_column_fix.sql ..................... superseded
--   20260120_fix_group_by.sql ......................... superseded
--   20260120_fix_nested_aggregates.sql ................ superseded
--   20260120_simplified_unit_stats.sql ................ §10.4 (definitive)
--   20260121_create_get_event_attendance_data_function.sql  EXCLUDED (wrong units layout, §13.2)
--   20260121_update_all_unit_ids.sql .................. DATA-ONLY (hardcoded unit id; not schema)
--   20260122_update_users_unit_ids.sql ................ DATA-ONLY (hardcoded unit id; not schema)
--   20260202_id_card_system_complete.sql .............. §6 constraints, §9.4, §10.9
--   20260315_fix_attendance_simple_function.sql ....... §10.5 (definitive)
--   20260315_fix_get_attendance_report_nested_aggregates.sql  superseded by 20260412
--   20260404_morning_satsang_attendance.sql ........... §7, §8, §9.5, §10.0, §10.10 (part)
--   20260412_exclude_morning_satsang_from_attendance_report.sql  §10.7 (definitive)
--   20260412_morning_attendance_report.sql ............ §10.10 monthly report RPCs
--   get_event_attendance_data.sql (undated) ........... EXCLUDED (broken SQL, §13.2)
--
-- ============================================================================
--  END OF schema.sql
-- ============================================================================
