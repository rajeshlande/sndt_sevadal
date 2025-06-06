-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view attendance records" ON public.sevadal_attendance;
DROP POLICY IF EXISTS "Users can insert attendance records" ON public.sevadal_attendance;
DROP POLICY IF EXISTS "Users can update attendance records" ON public.sevadal_attendance;

-- Enable Row Level Security
ALTER TABLE public.sevadal_attendance ENABLE ROW LEVEL SECURITY;

-- Create policies for sevadal_attendance
CREATE POLICY "Users can view attendance records"
    ON public.sevadal_attendance
    FOR SELECT
    USING (auth.role() = 'authenticated');

CREATE POLICY "Users can insert attendance records"
    ON public.sevadal_attendance
    FOR INSERT
    WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Users can update attendance records"
    ON public.sevadal_attendance
    FOR UPDATE
    USING (auth.role() = 'authenticated')
    WITH CHECK (auth.role() = 'authenticated');

-- Grant necessary permissions
GRANT ALL ON public.sevadal_attendance TO authenticated;
GRANT ALL ON public.sevadal_attendance TO service_role; 