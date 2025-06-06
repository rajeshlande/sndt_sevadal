-- Enable Row Level Security
ALTER TABLE public.sevadal_attendance ENABLE ROW LEVEL SECURITY;

-- Create policies for sevadal_attendance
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

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_sevadal_attendance_event_id ON public.sevadal_attendance(event_id);
CREATE INDEX IF NOT EXISTS idx_sevadal_attendance_member_id ON public.sevadal_attendance(member_id);
CREATE INDEX IF NOT EXISTS idx_sevadal_attendance_attendance_date ON public.sevadal_attendance(attendance_date);
CREATE INDEX IF NOT EXISTS idx_sevadal_attendance_marked_by ON public.sevadal_attendance(marked_by);
CREATE INDEX IF NOT EXISTS idx_sevadal_attendance_updated_by ON public.sevadal_attendance(updated_by); 