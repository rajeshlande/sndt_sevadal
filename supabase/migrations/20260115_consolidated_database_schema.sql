-- Consolidated Migration: Complete Database Schema
-- Created: 2026-01-15
-- Purpose: Complete database setup for Sevadal Member Management System
-- Consolidates all previous migrations into a single comprehensive schema

-- =================================================================
-- 1. USER MANAGEMENT TABLES
-- =================================================================

-- Create profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users(id) PRIMARY KEY,
    full_name TEXT,
    avatar_url TEXT,
    bio TEXT,
    phone TEXT,
    address TEXT,
    city TEXT,
    state TEXT,
    country TEXT,
    postal_code TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create user_settings table
CREATE TABLE IF NOT EXISTS public.user_settings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    settings JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(user_id)
);

-- Create notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    type VARCHAR(20) NOT NULL CHECK (type IN ('info', 'success', 'warning', 'error')),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    read BOOLEAN DEFAULT false,
    link VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- =================================================================
-- 2. EVENTS TABLE
-- =================================================================

-- Create events table with participation_gender
CREATE TABLE IF NOT EXISTS public.events (
  event_id uuid not null default gen_random_uuid (),
  event_name text not null,
  event_date date not null,
  location text null,
  created_by uuid null default auth.uid (),
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  remarks text null,
  category text null,
  participation_gender VARCHAR(10) NOT NULL DEFAULT 'both' CHECK (participation_gender IN ('male', 'female', 'both')),
  constraint events_pkey primary key (event_id),
  constraint events_created_by_fkey foreign KEY (created_by) references users (id)
) TABLESPACE pg_default;

-- =================================================================
-- 3. ID CARDS MANAGEMENT TABLES
-- =================================================================

-- Create ID Cards table
CREATE TABLE IF NOT EXISTS public.id_cards (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES sevadal_members(id) ON DELETE CASCADE,
  card_number text UNIQUE NOT NULL,
  qr_code text NOT NULL,
  full_name text NOT NULL,              -- Member details stored directly
  new_p_no text NULL,                   -- P-number for quick reference (same as card_number)
  contact_no text NULL,                   -- Contact for verification
  gender text NULL,                      -- Gender of the card holder (Male/Female/Other), synced from sevadal_members table
  issue_date date NOT NULL DEFAULT current_date,
  expiry_date date,
  status text NOT NULL DEFAULT 'Issued',
  issued_by uuid REFERENCES users(id),
  collected_date date,
  collected_by text,                     -- Name of person who collected the card (defaults to card holder)
  collection_reason text,
  replacement_reason text,
  notes text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT id_cards_status_check CHECK (
    status IN ('Issued', 'Active', 'Collected', 'Lost', 'Damaged', 'Expired', 'Replaced')
  ),
  CONSTRAINT id_cards_pkey PRIMARY KEY (id)
);

-- Create ID Card Transactions table
CREATE TABLE IF NOT EXISTS public.id_card_transactions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  id_card_id uuid NOT NULL REFERENCES id_cards(id) ON DELETE CASCADE,
  transaction_type text NOT NULL,
  transaction_date date NOT NULL DEFAULT current_date,
  performed_by uuid REFERENCES users(id),
  full_name text NOT NULL,              -- Member name at transaction time
  new_p_no text NULL,                   -- P-number for quick reference
  notes text,
  old_status text,
  new_status text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT id_card_transactions_type_check CHECK (
    transaction_type IN ('Issued', 'Collected', 'Lost', 'Damaged', 'Replaced', 'Renewed')
  ),
  CONSTRAINT id_card_transactions_pkey PRIMARY KEY (id)
);

-- =================================================================
-- 4. ENHANCED SEVADAL_MEMBERS TABLE
-- =================================================================

-- Note: sevadal_members table is assumed to exist with basic structure
-- This migration adds the registration_status column if it doesn't exist

-- Add registration_status column to track member registration/unregistration status
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'sevadal_members' 
    AND column_name = 'registration_status'
  ) THEN
    ALTER TABLE public.sevadal_members 
    ADD COLUMN registration_status text NULL;
    
    -- Create index for registration_status field for better performance
    CREATE INDEX IF NOT EXISTS idx_sevadal_members_registration_status 
    ON public.sevadal_members USING btree (registration_status) 
    TABLESPACE pg_default;
    
    -- Add constraint to ensure valid registration status values (only Registered and Unregistered)
    ALTER TABLE public.sevadal_members 
    ADD CONSTRAINT sevadal_members_registration_status_check 
    CHECK (
      registration_status = ANY (
        ARRAY['Registered'::text, 'Unregistered'::text]
      )
    );
    
    -- Add comment to describe the new column
    COMMENT ON COLUMN public.sevadal_members.registration_status IS 'Registration status of the member (Registered/Unregistered) based on SNSD number format';
    
    -- Update existing records based on new_p_no format
    -- If new_p_no contains "SNSD" with year and number pattern (like SNSD202012338) → Registered
    -- If new_p_no is null or doesn't contain "SNSD" → Unregistered
    UPDATE public.sevadal_members 
    SET registration_status = CASE 
      WHEN new_p_no IS NOT NULL 
           AND new_p_no LIKE 'SNSD%' 
           AND LENGTH(new_p_no) >= 11 THEN 'Registered'
      ELSE 'Unregistered'
    END;
  END IF;
END $$;

-- =================================================================
-- 5. ENHANCED SEVADAL_ATTENDANCE TABLE
-- =================================================================

-- Note: sevadal_attendance table is assumed to exist with basic structure
-- This migration adds QR attendance fields if they don't exist

DO $$
BEGIN
  -- Add QR attendance fields to sevadal_attendance table
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'sevadal_attendance' 
    AND column_name = 'check_in_method'
  ) THEN
    ALTER TABLE sevadal_attendance 
    ADD COLUMN IF NOT EXISTS check_in_method TEXT DEFAULT 'manual' CHECK (check_in_method IN ('manual', 'qr_scan')),
    ADD COLUMN IF NOT EXISTS qr_scanned_at TIMESTAMP WITH TIME ZONE NULL;
    
    -- Add index on qr_scanned_at for performance
    CREATE INDEX IF NOT EXISTS idx_sevadal_attendance_qr_scanned_at ON sevadal_attendance(qr_scanned_at);
    
    -- Add index on check_in_method for filtering
    CREATE INDEX IF NOT EXISTS idx_sevadal_attendance_check_in_method ON sevadal_attendance(check_in_method);
    
    -- Add comment for documentation
    COMMENT ON COLUMN sevadal_attendance.check_in_method IS 'Method used for check-in: manual or qr_scan';
    COMMENT ON COLUMN sevadal_attendance.qr_scanned_at IS 'Timestamp when QR code was scanned (null for manual check-ins)';
  END IF;
END $$;

-- =================================================================
-- 6. INDEXES FOR PERFORMANCE OPTIMIZATION
-- =================================================================

-- Create indexes for user management tables
CREATE INDEX IF NOT EXISTS idx_user_settings_user_id ON public.user_settings(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at);

-- Create performance indexes for ID Cards
CREATE INDEX IF NOT EXISTS idx_id_cards_member_id ON public.id_cards(member_id);
CREATE INDEX IF NOT EXISTS idx_id_cards_card_number ON public.id_cards(card_number);
CREATE INDEX IF NOT EXISTS idx_id_cards_qr_code ON public.id_cards(qr_code);
CREATE INDEX IF NOT EXISTS idx_id_cards_status ON public.id_cards(status);
CREATE INDEX IF NOT EXISTS idx_id_cards_gender ON public.id_cards USING btree (gender);
CREATE INDEX IF NOT EXISTS idx_id_cards_search ON public.id_cards(full_name, new_p_no, contact_no);

-- Create performance indexes for ID Card Transactions
CREATE INDEX IF NOT EXISTS idx_transactions_card ON public.id_card_transactions(id_card_id);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON public.id_card_transactions(transaction_type);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON public.id_card_transactions(transaction_date);

-- Create indexes for attendance table
CREATE INDEX IF NOT EXISTS idx_sevadal_attendance_event_id ON public.sevadal_attendance(event_id);
CREATE INDEX IF NOT EXISTS idx_sevadal_attendance_member_id ON public.sevadal_attendance(member_id);
CREATE INDEX IF NOT EXISTS idx_sevadal_attendance_attendance_date ON public.sevadal_attendance(attendance_date);
CREATE INDEX IF NOT EXISTS idx_sevadal_attendance_marked_by ON public.sevadal_attendance(marked_by);
CREATE INDEX IF NOT EXISTS idx_sevadal_attendance_updated_by ON public.sevadal_attendance(updated_by);

-- =================================================================
-- 7. TRIGGERS AND FUNCTIONS
-- =================================================================

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_user_settings_updated_at
    BEFORE UPDATE ON public.user_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_notifications_updated_at
    BEFORE UPDATE ON public.notifications
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create function to handle new user signup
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create updated_at trigger for profiles
CREATE TRIGGER on_profile_updated
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create trigger to sync member data when card is issued
CREATE OR REPLACE FUNCTION sync_member_data_to_card()
RETURNS TRIGGER AS $$
BEGIN
  -- Auto-populate member data when card is created
  IF TG_OP = 'INSERT' THEN
    UPDATE id_cards SET
      card_number = COALESCE(NEW.card_number, m.new_p_no, 'CARD-' || EXTRACT(EPOCH FROM NOW())::text),
      full_name = m.full_name,
      new_p_no = m.new_p_no,
      contact_no = m.contact_no,
      gender = m.gender,
      collected_by = m.full_name  -- Default to card holder's name
    FROM sevadal_members m
    WHERE m.id = NEW.member_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically sync member data
DROP TRIGGER IF EXISTS trigger_sync_member_data ON public.id_cards;
CREATE TRIGGER trigger_sync_member_data
  AFTER INSERT ON public.id_cards
  FOR EACH ROW EXECUTE FUNCTION sync_member_data_to_card();

-- =================================================================
-- 8. ROW LEVEL SECURITY (RLS) POLICIES
-- =================================================================

-- Enable RLS for all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.id_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.id_card_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sevadal_attendance ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view their own profile"
    ON public.profiles
    FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
    ON public.profiles
    FOR UPDATE
    USING (auth.uid() = id);

-- User settings policies
CREATE POLICY "Users can view their own settings"
    ON public.user_settings FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own settings"
    ON public.user_settings FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own settings"
    ON public.user_settings FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Notifications policies
CREATE POLICY "Users can view their own notifications"
    ON public.notifications FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own notifications"
    ON public.notifications FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications"
    ON public.notifications FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own notifications"
    ON public.notifications FOR DELETE
    USING (auth.uid() = user_id);

-- Events policies
CREATE POLICY "Authenticated users can select events"
  ON public.events FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can insert events"
  ON public.events FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update events"
  ON public.events FOR UPDATE
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete events"
  ON public.events FOR DELETE
  USING (auth.role() = 'authenticated');

-- ID Cards policies
CREATE POLICY "Users can view ID cards" ON public.id_cards
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Users can insert ID cards" ON public.id_cards
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Users can update ID cards" ON public.id_cards
  FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Users can delete ID cards" ON public.id_cards
  FOR DELETE USING (auth.role() = 'authenticated');

-- ID Card Transactions policies
CREATE POLICY "Users can view ID card transactions" ON public.id_card_transactions
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Users can insert ID card transactions" ON public.id_card_transactions
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Users can update ID card transactions" ON public.id_card_transactions
  FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Users can delete ID card transactions" ON public.id_card_transactions
  FOR DELETE USING (auth.role() = 'authenticated');

-- Attendance policies
CREATE POLICY "Users can view attendance records"
    ON public.sevadal_attendance
    FOR SELECT
    USING (true);

CREATE POLICY "Users can insert attendance records"
    ON public.sevadal_attendance
    FOR INSERT
    WITH CHECK (auth.uid() = marked_by);

CREATE POLICY "Users can update attendance records"
    ON public.sevadal_attendance
    FOR UPDATE
    USING (auth.uid() = updated_by)
    WITH CHECK (auth.uid() = updated_by);

-- =================================================================
-- 9. PERMISSIONS
-- =================================================================

-- Grant permissions for ID cards tables
GRANT ALL ON public.id_cards TO authenticated;
GRANT ALL ON public.id_card_transactions TO authenticated;
GRANT SELECT ON public.id_cards TO anon;
GRANT SELECT ON public.id_card_transactions TO anon;

-- =================================================================
-- 10. DATA MIGRATION AND SYNC
-- =================================================================

-- Sync gender data for existing ID cards
UPDATE public.id_cards 
SET gender = sevadal_members.gender 
FROM public.sevadal_members 
WHERE public.id_cards.member_id = public.sevadal_members.id 
AND public.sevadal_members.gender IS NOT NULL
AND public.id_cards.gender IS NULL;

-- =================================================================
-- 11. RPC FUNCTIONS FOR REPORTING AND ANALYTICS
-- =================================================================

-- Function to get event attendance with member details
DROP FUNCTION IF EXISTS get_event_attendance(UUID, TEXT);

CREATE FUNCTION get_event_attendance(
  p_event_id UUID,
  p_gender TEXT DEFAULT NULL
)
RETURNS TABLE (
  member_id UUID,
  full_name TEXT,
  gender TEXT,
  designation TEXT,
  group_local TEXT,
  attendance_status TEXT,
  attendance_time TIME,
  attendance_date DATE,
  id UUID,
  marked_by UUID,
  updated_by UUID,
  event_id UUID,
  remarks TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    sm.id AS member_id,
    sm.full_name,
    sm.gender,
    COALESCE(sm.designation, '') AS designation,
    COALESCE(sm.group_local, '') AS group_local,
    COALESCE(sa.attendance_status, 'Absent') AS attendance_status,
    sa.attendance_time,
    sa.attendance_date AS attendance_date,
    sa.id,
    sa.marked_by,
    sa.updated_by,
    sa.event_id,
    sa.remarks
  FROM sevadal_members sm
  LEFT JOIN sevadal_attendance sa 
    ON sm.id = sa.member_id 
    AND sa.event_id = p_event_id
  WHERE sm.status = 'Active'
    AND (p_gender IS NULL OR sm.gender = p_gender)
  ORDER BY sm.full_name;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION get_event_attendance(UUID, TEXT) TO authenticated;

-- Function to get attendance records with formatted dates and filtering
DROP FUNCTION IF EXISTS list_attendance_records(TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER);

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

-- Function to get aggregated attendance report data
DROP FUNCTION IF EXISTS get_attendance_report(DATE, DATE, INTEGER, INTEGER);

CREATE OR REPLACE FUNCTION get_attendance_report(
  p_start_date DATE,
  p_end_date DATE,
  p_limit INTEGER DEFAULT 1000,
  p_offset INTEGER DEFAULT 0
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result JSONB;
  v_total_members INTEGER;
  v_total_events INTEGER;
BEGIN
  -- Get summary statistics
  SELECT 
    COUNT(DISTINCT e.event_id)::INTEGER,
    COUNT(DISTINCT sm.id)::INTEGER
  INTO v_total_events, v_total_members
  FROM events e
  CROSS JOIN sevadal_members sm
  WHERE e.event_date BETWEEN p_start_date AND p_end_date
    AND sm.status = 'Active';

  -- Build comprehensive result with aggregated data
  SELECT jsonb_build_object(
    'summary', jsonb_build_object(
      'total_events', v_total_events,
      'total_members', v_total_members,
      'date_range', jsonb_build_object(
        'start', p_start_date,
        'end', p_end_date
      )
    ),
    'events', (
      SELECT jsonb_agg(
        jsonb_build_object(
          'event_id', e.event_id,
          'event_name', e.event_name,
          'event_date', e.event_date,
          'location', e.location,
          'total_attendance', COUNT(DISTINCT sa.member_id),
          'present_count', COUNT(DISTINCT CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN sa.member_id END),
          'absent_count', COUNT(DISTINCT CASE WHEN sa.attendance_status = 'Absent' THEN sa.member_id END)
        )
        ORDER BY e.event_date DESC
      )
      FROM events e
      LEFT JOIN sevadal_attendance sa ON sa.event_id = e.event_id
      WHERE e.event_date BETWEEN p_start_date AND p_end_date
      GROUP BY e.event_id, e.event_name, e.event_date, e.location
    ),
    'member_stats', (
      SELECT jsonb_agg(
        jsonb_build_object(
          'member_id', sm.id,
          'full_name', sm.full_name,
          'gender', sm.gender,
          'designation', sm.designation,
          'group_local', sm.group_local,
          'date_of_admission', sm.date_of_admission,
          'date_of_belt_badges', sm.date_of_belt_badges,
          'date_of_enrollment', sm.date_of_enrollment,
          'present_count', COUNT(CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN 1 END),
          'present_on_vardi_count', COUNT(CASE WHEN sa.attendance_status = 'Present on Vardi' THEN 1 END),
          'absent_count', COUNT(CASE WHEN sa.attendance_status = 'Absent' THEN 1 END),
          'total_events', v_total_events,
          'attendance_percentage', CASE 
            WHEN v_total_events > 0 THEN 
              ROUND((COUNT(CASE WHEN sa.attendance_status IN ('Present', 'Present on Vardi') THEN 1 END)::NUMERIC / v_total_events) * 100, 2)
            ELSE 0
          END,
          'attendance_details', (
            SELECT jsonb_agg(
              jsonb_build_object(
                'event_id', e2.event_id,
                'event_name', e2.event_name,
                'event_date', e2.event_date,
                'attendance_status', COALESCE(sa2.attendance_status, 'Absent'),
                'attendance_time', sa2.attendance_time,
                'remarks', sa2.remarks
              )
              ORDER BY e2.event_date DESC
            )
            FROM events e2
            LEFT JOIN sevadal_attendance sa2 
              ON sa2.event_id = e2.event_id 
              AND sa2.member_id = sm.id
            WHERE e2.event_date BETWEEN p_start_date AND p_end_date
          )
        )
        ORDER BY sm.full_name
      )
      FROM sevadal_members sm
      LEFT JOIN sevadal_attendance sa 
        ON sa.member_id = sm.id
        AND sa.attendance_date BETWEEN p_start_date AND p_end_date
      WHERE sm.status = 'Active'
      GROUP BY sm.id, sm.full_name, sm.gender, sm.designation, sm.group_local, 
               sm.date_of_admission, sm.date_of_belt_badges, sm.date_of_enrollment
      ORDER BY sm.full_name
      LIMIT p_limit
      OFFSET p_offset
    ),
    'pagination', jsonb_build_object(
      'limit', p_limit,
      'offset', p_offset,
      'total_members', v_total_members
    )
  ) INTO v_result;
  
  RETURN v_result;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION get_attendance_report(DATE, DATE, INTEGER, INTEGER) TO authenticated;

-- Function to get dashboard statistics
DROP FUNCTION IF EXISTS public.get_dashboard_stats();

CREATE FUNCTION public.get_dashboard_stats()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_today DATE := CURRENT_DATE;
  v_month_start DATE := DATE_TRUNC('month', v_now)::DATE;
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
  -- Member aggregates
  SELECT
    COUNT(*) AS total_members,
    COUNT(*) FILTER (WHERE status = 'Active') AS active_members,
    COUNT(*) FILTER (WHERE status = 'Active' AND gender = 'male') AS active_male_members,
    COUNT(*) FILTER (WHERE status = 'Active' AND gender = 'female') AS active_female_members,
    COUNT(*) FILTER (WHERE created_at <= v_last_month_start) AS last_month_members
  INTO
    v_total_members,
    v_active_members,
    v_active_male_members,
    v_active_female_members,
    v_last_month_members
  FROM sevadal_members;

  -- Event aggregates
  SELECT
    COUNT(*) AS total_events,
    COUNT(*) FILTER (WHERE DATE_TRUNC('month', event_date::timestamptz) = DATE_TRUNC('month', v_now)) AS events_this_month,
    COUNT(*) FILTER (WHERE event_date::date > v_today) AS upcoming_events
  INTO
    v_total_events,
    v_events_this_month,
    v_upcoming_events
  FROM events;

  -- Attendance aggregates
  SELECT COUNT(*) INTO v_total_attendance FROM sevadal_attendance;

  -- Most recent past event
  SELECT
    e.event_id,
    e.event_name,
    e.event_date::date
  INTO
    v_recent_event_id,
    v_recent_event_name,
    v_recent_event_date
  FROM events e
  WHERE e.event_date::date <= v_today
  ORDER BY e.event_date DESC
  LIMIT 1;

  IF v_recent_event_id IS NOT NULL THEN
    SELECT
      COUNT(*) FILTER (WHERE sa.attendance_status IN ('Present', 'Present on Vardi')) AS total_present,
      COUNT(*) FILTER (
        WHERE sa.attendance_status IN ('Present', 'Present on Vardi')
          AND sm.gender = 'male'
      ) AS male_present,
      COUNT(*) FILTER (
        WHERE sa.attendance_status IN ('Present', 'Present on Vardi')
          AND sm.gender = 'female'
      ) AS female_present
    INTO
      v_recent_event_attendance,
      v_recent_event_male,
      v_recent_event_female
    FROM sevadal_attendance sa
    JOIN sevadal_members sm ON sm.id = sa.member_id
    WHERE sa.event_id = v_recent_event_id;
  END IF;

  -- Derived metrics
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

GRANT EXECUTE ON FUNCTION public.get_dashboard_stats() TO authenticated;

-- Function to list events enriched with attendance data
DROP FUNCTION IF EXISTS list_events_enriched(TEXT, TEXT, INTEGER, INTEGER);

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
     ILIKE(e.event_name, '%' || p_search || '%') OR 
     ILIKE(e.location, '%' || p_search || '%') OR
     ILIKE(e.remarks, '%' || p_search || '%'))
    AND (p_category_filter IS NULL OR e.category = p_category_filter)
  GROUP BY e.event_id, e.event_name, e.event_date, e.location, e.category, e.participation_gender, e.created_by, e.created_at, e.updated_at, e.remarks
  ORDER BY e.event_date DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION list_events_enriched(TEXT, TEXT, INTEGER, INTEGER) TO authenticated;

-- Function to get event attendance with units data
DROP FUNCTION IF EXISTS get_event_attendance_with_units(UUID, TEXT);

CREATE OR REPLACE FUNCTION get_event_attendance_with_units(
  p_event_id UUID,
  p_gender_filter TEXT DEFAULT NULL
)
RETURNS TABLE (
  member_id UUID,
  full_name TEXT,
  gender TEXT,
  designation TEXT,
  group_local TEXT,
  unit_name TEXT,
  unit_id UUID,
  attendance_status TEXT,
  attendance_time TIME,
  attendance_date DATE,
  attendance_id UUID,
  marked_by UUID,
  updated_by UUID,
  event_id UUID,
  remarks TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    sm.id AS member_id,
    sm.full_name,
    sm.gender,
    COALESCE(sm.designation, '') AS designation,
    COALESCE(sm.group_local, '') AS group_local,
    COALESCE(u.unit_name, '') AS unit_name,
    sm.unit_id,
    COALESCE(sa.attendance_status, 'Absent') AS attendance_status,
    sa.attendance_time,
    sa.attendance_date AS attendance_date,
    sa.id AS attendance_id,
    sa.marked_by,
    sa.updated_by,
    sa.event_id,
    sa.remarks
  FROM sevadal_members sm
  LEFT JOIN sevadal_attendance sa 
    ON sm.id = sa.member_id 
    AND sa.event_id = p_event_id
  LEFT JOIN units u ON sm.unit_id = u.unit_id
  WHERE sm.status = 'Active'
    AND (p_gender_filter IS NULL OR sm.gender = p_gender_filter)
  ORDER BY u.unit_name, sm.full_name;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION get_event_attendance_with_units(UUID, TEXT) TO authenticated;

-- =================================================================
-- MIGRATION COMPLETE
-- =================================================================

-- This consolidated migration includes:
-- 1. User management (profiles, settings, notifications)
-- 2. Events management
-- 3. ID cards and transactions system
-- 4. Enhanced sevadal_members with registration_status
-- 5. Enhanced sevadal_attendance with QR support
-- 6. All necessary indexes, triggers, and RLS policies
-- 7. Data migration and sync operations
-- 8. Complete RPC functions for reporting and analytics
-- 9. Performance-optimized queries and aggregations
