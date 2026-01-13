-- Migration: Recreate ID Cards and ID Card Transactions tables
-- Created: 2026-01-12
-- Purpose: Drop and recreate ID card tables with updated schema

-- Drop existing tables and triggers
DROP TRIGGER IF EXISTS trigger_sync_member_data ON public.id_cards;
DROP FUNCTION IF EXISTS sync_member_data_to_card();
DROP TABLE IF EXISTS public.id_card_transactions;
DROP TABLE IF EXISTS public.id_cards;

-- Create ID Cards table
CREATE TABLE public.id_cards (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES sevadal_members(id) ON DELETE CASCADE,
  card_number text UNIQUE NOT NULL,
  qr_code text NOT NULL,
  full_name text NOT NULL,              -- Member details stored directly
  new_p_no text NULL,                   -- P-number for quick reference (same as card_number)
  contact_no text NULL,                   -- Contact for verification
  issue_date date NOT NULL DEFAULT current_date,
  expiry_date date,
  status text NOT NULL DEFAULT 'Issued',
  issued_by uuid REFERENCES users(id),
  collected_by text,                     -- Name of person who collected the card (for both issue and collection)
  collected_date date,                   -- Date when card was collected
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
CREATE TABLE public.id_card_transactions (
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

-- Create performance indexes for ID Cards
CREATE INDEX idx_id_cards_member_id ON public.id_cards(member_id);
CREATE INDEX idx_id_cards_card_number ON public.id_cards(card_number);
CREATE INDEX idx_id_cards_qr_code ON public.id_cards(qr_code);
CREATE INDEX idx_id_cards_status ON public.id_cards(status);
CREATE INDEX idx_id_cards_search ON public.id_cards(full_name, new_p_no, contact_no);

-- Create performance indexes for ID Card Transactions
CREATE INDEX idx_transactions_card ON public.id_card_transactions(id_card_id);
CREATE INDEX idx_transactions_type ON public.id_card_transactions(transaction_type);
CREATE INDEX idx_transactions_date ON public.id_card_transactions(transaction_date);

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
      collected_by = COALESCE(NEW.collected_by, m.full_name)  -- Default to card holder's name or provided collector
    FROM sevadal_members m
    WHERE m.id = NEW.member_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically sync member data
CREATE TRIGGER trigger_sync_member_data
  AFTER INSERT ON public.id_cards
  FOR EACH ROW
  EXECUTE FUNCTION sync_member_data_to_card();

-- Create RLS (Row Level Security) policies for ID Cards
ALTER TABLE public.id_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view ID cards" ON public.id_cards
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Users can insert ID cards" ON public.id_cards
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Users can update ID cards" ON public.id_cards
  FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Users can delete ID cards" ON public.id_cards
  FOR DELETE USING (auth.role() = 'authenticated');

-- Create RLS (Row Level Security) policies for ID Card Transactions
ALTER TABLE public.id_card_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view ID card transactions" ON public.id_card_transactions
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Users can insert ID card transactions" ON public.id_card_transactions
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Users can update ID card transactions" ON public.id_card_transactions
  FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Users can delete ID card transactions" ON public.id_card_transactions
  FOR DELETE USING (auth.role() = 'authenticated');

-- Grant permissions
GRANT ALL ON public.id_cards TO authenticated;
GRANT ALL ON public.id_card_transactions TO authenticated;
GRANT SELECT ON public.id_cards TO anon;
GRANT SELECT ON public.id_card_transactions TO anon;
