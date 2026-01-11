-- Migration: Add QR code attendance fields
-- Date: 2025-01-05
-- Purpose: Add fields to track QR code check-ins and attendance methods

-- Add QR attendance fields to sevadal_attendance table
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
