-- Migration: Fix ID Card Trigger to Prevent Duplicate Card Numbers
-- Created: 2026-01-12
-- Purpose: Remove problematic trigger that causes duplicate card number conflicts

-- Drop the problematic trigger that overwrites card_number with member's new_p_no
DROP TRIGGER IF EXISTS trigger_sync_member_data ON public.id_cards;

-- Drop the function as well
DROP FUNCTION IF EXISTS sync_member_data_to_card();

-- Note: The trigger was causing duplicate key violations because:
-- 1. INSERT happens with provided card_number
-- 2. Trigger fires AFTER INSERT and updates card_number to member.new_p_no
-- 3. If member.new_p_no already exists in another record, unique constraint fails
-- 4. This prevents issuing cards with custom numbers

-- Card issuance should use the provided card_number directly
-- Member data should be synced at application level, not database trigger level
