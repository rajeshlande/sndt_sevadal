-- Migration: Complete ID Card System Implementation
-- Created: 2026-02-02
-- Purpose: Consolidate all ID card business rules, reissue functionality, and data integrity
-- This migration replaces and consolidates all previous ID card related migrations

-- Step 1: Clean existing bad data - Convert JSON arrays to plain text
UPDATE id_cards 
SET card_number = REPLACE(REPLACE(card_number, '[', ''), ']', '')
WHERE card_number LIKE '[%]';

-- Step 2: Trim any whitespace from cleaned card numbers
UPDATE id_cards 
SET card_number = TRIM(card_number)
WHERE card_number IS NOT NULL;

-- Step 3: Add CHECK constraint to prevent JSON-style values in the future
ALTER TABLE id_cards 
ADD CONSTRAINT IF NOT EXISTS check_card_number_format 
CHECK (
    card_number NOT LIKE '[%]' AND 
    card_number NOT LIKE '%]' AND
    LENGTH(TRIM(card_number)) > 0
);

-- Step 4: Create partial unique index for card numbers (one active card per member)
CREATE UNIQUE INDEX IF NOT EXISTS id_cards_unique_active_card_number 
ON id_cards (member_id) 
WHERE status IN ('Issued', 'Active');

-- Step 5: Function to validate ID card issuance
CREATE OR REPLACE FUNCTION validate_id_card_issuance()
RETURNS TRIGGER AS $$
DECLARE
    latest_card RECORD;
    current_status TEXT;
BEGIN
    -- Business Rule: Check if member can receive a new card
    SELECT * INTO latest_card
    FROM id_cards
    WHERE member_id = NEW.member_id
    ORDER BY created_at DESC
    LIMIT 1;

    -- If member has existing card, validate business rules
    IF FOUND THEN
        current_status := latest_card.status;
        
        -- Block issuance if member has: Issued or Active card
        IF current_status IN ('Issued', 'Active') THEN
            RAISE EXCEPTION 'Cannot issue new card. Member % already has a card with status: %', 
                NEW.member_id, current_status
            USING HINT = 'Please collect the existing card first before issuing a new one.';
        END IF;
        
        -- Allow issuance only if latest card status is: Collected, Lost, Damaged, Expired, Replaced
        IF current_status NOT IN ('Collected', 'Lost', 'Damaged', 'Expired', 'Replaced', NULL) THEN
            RAISE EXCEPTION 'Cannot issue card. Current card status (%) does not allow new issuance', current_status
            USING HINT = 'Card status must be one of: Collected, Lost, Damaged, Expired, Replaced';
        END IF;
    END IF;

    -- Data Validation: Ensure card_number is plain text (not JSON)
    IF NEW.card_number LIKE '[%]' OR NEW.card_number LIKE '%]' THEN
        RAISE EXCEPTION 'Card number cannot be stored as JSON array. Found: %', NEW.card_number
        USING HINT = 'Card number must be plain text, not JSON format like ["SNSD123"].';
    END IF;

    -- Set default values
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
$$ LANGUAGE plpgsql;

-- Step 6: Function to validate ID card collection
CREATE OR REPLACE FUNCTION validate_id_card_collection()
RETURNS TRIGGER AS $$
BEGIN
    -- Business Rule: Card can only be collected if status is Issued or Active
    IF OLD.status NOT IN ('Issued', 'Active') THEN
        RAISE EXCEPTION 'Cannot collect card with status: %', OLD.status
        USING HINT = 'Only cards with status Issued or Active can be collected.';
    END IF;

    -- Business Rule: Collection must set required fields
    IF NEW.collected_by IS NULL OR TRIM(NEW.collected_by) = '' THEN
        RAISE EXCEPTION 'Collected by is required when collecting a card'
        USING HINT = 'Please specify who collected the card.';
    END IF;

    IF NEW.collected_date IS NULL THEN
        NEW.collected_date := CURRENT_DATE;
    END IF;

    -- Set status to Collected
    NEW.status := 'Collected';
    NEW.updated_at := NOW();

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 7: Function to validate all status transitions
CREATE OR REPLACE FUNCTION validate_id_card_status_transition()
RETURNS TRIGGER AS $$
DECLARE
    old_status TEXT;
    new_status TEXT;
    active_cards_count INTEGER;
BEGIN
    old_status := OLD.status;
    new_status := NEW.status;

    -- Skip validation if status hasn't changed
    IF old_status = new_status THEN
        RETURN NEW;
    END IF;

    -- Define valid transitions matrix
    -- Issued → Collected, Issued (no change)
    -- Active → Collected, Lost, Damaged, Expired
    -- Lost, Damaged → Replaced
    -- Collected → Issued (re-issue), Collected (no change)
    -- Expired, Replaced → Any (no restrictions for reissue)

    -- Validate specific transitions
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

    -- Special validation for Collected → Issued (re-issue)
    IF old_status = 'Collected' AND new_status = 'Issued' THEN
        -- Check if member already has an Issued or Active card (excluding current card)
        SELECT COUNT(*) INTO active_cards_count
        FROM id_cards
        WHERE member_id = NEW.member_id
        AND status IN ('Issued', 'Active')
        AND id != NEW.id; -- Exclude current card being reissued
        
        IF active_cards_count > 0 THEN
            RAISE EXCEPTION 'Cannot re-issue card. Member already has another active card'
            USING HINT = 'Member can only have one Issued or Active card at a time';
        END IF;
    END IF;

    -- Update timestamp
    NEW.updated_at := NOW();

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 8: Function to create transaction logs (prevents duplicates)
CREATE OR REPLACE FUNCTION create_id_card_transaction()
RETURNS TRIGGER AS $$
DECLARE
    v_transaction_type TEXT;
    v_old_status TEXT;
    v_new_status TEXT;
    v_performed_by UUID;
    existing_transaction RECORD;
BEGIN
    -- Skip if status hasn't changed (for UPDATE operations)
    IF TG_OP = 'UPDATE' AND OLD.status = NEW.status THEN
        RETURN NEW;
    END IF;

    -- Determine transaction type based on operation and status change
    IF TG_OP = 'INSERT' THEN
        v_transaction_type := 'Issued';
        v_old_status := NULL;
        v_new_status := NEW.status;
        v_performed_by := NEW.issued_by;
    ELSIF TG_OP = 'UPDATE' THEN
        v_old_status := OLD.status;
        v_new_status := NEW.status;
        v_performed_by := NEW.issued_by;
        
        -- Determine transaction type based on status change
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

    -- Check for duplicate transaction (same card, same transition, same day)
    SELECT * INTO existing_transaction
    FROM id_card_transactions
    WHERE id_card_id = COALESCE(NEW.id, OLD.id)
    AND old_status = v_old_status
    AND new_status = v_new_status
    AND transaction_type = v_transaction_type
    AND DATE(transaction_date) = CURRENT_DATE
    ORDER BY transaction_date DESC
    LIMIT 1;

    -- If duplicate found, skip creating new transaction
    IF FOUND THEN
        RETURN NEW;
    END IF;

    -- Create transaction record
    INSERT INTO id_card_transactions (
        id_card_id,
        transaction_type,
        old_status,
        new_status,
        performed_by,
        transaction_date
    ) VALUES (
        COALESCE(NEW.id, OLD.id),
        v_transaction_type,
        v_old_status,
        v_new_status,
        v_performed_by,
        NOW()
    );

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 9: Reissue enhancement functions
-- Add a helper function for reissuing collected cards
CREATE OR REPLACE FUNCTION reissue_collected_card(
    p_card_id UUID,
    p_new_issue_date DATE DEFAULT CURRENT_DATE,
    p_new_expiry_date DATE DEFAULT NULL,
    p_notes TEXT DEFAULT NULL,
    p_issued_by UUID DEFAULT NULL
)
RETURNS TABLE (
    success BOOLEAN,
    message TEXT,
    card_data id_cards
) AS $$
DECLARE
    current_card RECORD;
    other_active_cards INTEGER;
BEGIN
    -- Get the current card
    SELECT * INTO current_card
    FROM id_cards
    WHERE id = p_card_id;
    
    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'Card not found', NULL::id_cards;
        RETURN;
    END IF;
    
    -- Check if card is in Collected status
    IF current_card.status != 'Collected' THEN
        RETURN QUERY SELECT false, 'Card must be in Collected status to be reissued', NULL::id_cards;
        RETURN;
    END IF;
    
    -- Check if member has other active cards
    SELECT COUNT(*) INTO other_active_cards
    FROM id_cards
    WHERE member_id = current_card.member_id
    AND status IN ('Issued', 'Active')
    AND id != p_card_id;
    
    IF other_active_cards > 0 THEN
        RETURN QUERY SELECT false, 'Member already has another active card', NULL::id_cards;
        RETURN;
    END IF;
    
    -- Update the card to Issued status
    UPDATE id_cards
    SET 
        status = 'Issued',
        issue_date = COALESCE(p_new_issue_date, CURRENT_DATE),
        expiry_date = p_new_expiry_date,
        notes = COALESCE(p_notes, 'Card reissued'),
        issued_by = p_issued_by,
        updated_at = NOW()
    WHERE id = p_card_id
    RETURNING * INTO current_card;
    
    -- Return success
    RETURN QUERY SELECT true, 'Card reissued successfully', current_card;
END;
$$ LANGUAGE plpgsql;

-- Step 10: Create a trigger to handle reissue attempts via INSERT
-- This will catch attempts to create new cards when a collected card exists
CREATE OR REPLACE FUNCTION handle_reissue_logic()
RETURNS TRIGGER AS $$
DECLARE
    collected_card RECORD;
BEGIN
    -- Check if this might be a reissue attempt
    -- Look for a collected card for the same member
    SELECT * INTO collected_card
    FROM id_cards
    WHERE member_id = NEW.member_id
    AND status = 'Collected'
    ORDER BY created_at DESC
    LIMIT 1;
    
    -- If we find a collected card, this might be a reissue attempt
    IF FOUND THEN
        -- Check if the card number matches (reissuing same card)
        IF TRIM(NEW.card_number) = TRIM(collected_card.card_number) THEN
            -- This looks like a reissue attempt - suggest using the reissue function
            RAISE EXCEPTION 'Reissue detected. Use the reissue_collected_card function or update the existing collected card (ID: %) instead of creating a new card.', 
                collected_card.id
            USING HINT = 'Card reissue should be done by updating the existing collected card, not creating a new one.';
        END IF;
    END IF;
    
    -- Continue with normal validation
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 11: Create all triggers
-- Drop existing triggers to avoid conflicts
DROP TRIGGER IF EXISTS trigger_create_transaction ON id_cards;
DROP TRIGGER IF EXISTS trigger_validate_id_card_collection ON id_cards;
DROP TRIGGER IF EXISTS trigger_validate_id_card_issuance ON id_cards;
DROP TRIGGER IF EXISTS trigger_validate_status_transition ON id_cards;
DROP TRIGGER IF EXISTS trigger_handle_reissue_logic ON id_cards;

-- Create triggers for validation and logging
CREATE TRIGGER trigger_handle_reissue_logic
BEFORE INSERT ON id_cards
FOR EACH ROW
EXECUTE FUNCTION handle_reissue_logic();

CREATE TRIGGER trigger_validate_id_card_issuance
BEFORE INSERT ON id_cards
FOR EACH ROW
EXECUTE FUNCTION validate_id_card_issuance();

CREATE TRIGGER trigger_validate_id_card_collection
BEFORE UPDATE ON id_cards
FOR EACH ROW
WHEN (OLD.status IN ('Issued', 'Active') AND NEW.status = 'Collected')
EXECUTE FUNCTION validate_id_card_collection();

CREATE TRIGGER trigger_validate_status_transition
BEFORE UPDATE ON id_cards
FOR EACH ROW
EXECUTE FUNCTION validate_id_card_status_transition();

CREATE TRIGGER trigger_create_transaction
AFTER INSERT OR UPDATE ON id_cards
FOR EACH ROW
EXECUTE FUNCTION create_id_card_transaction();

-- Step 12: Verification
-- This will show all active triggers for verification
SELECT 
    tgname as trigger_name,
    tgenabled as is_enabled,
    tgrelid::regclass as table_name,
    tgfoid::regproc as function_name
FROM pg_trigger 
WHERE tgrelid = 'id_cards'::regclass 
AND NOT tgisinternal
ORDER BY tgname;
