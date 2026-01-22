-- Update all records in users table to set unit_id to specified value
UPDATE public.users 
SET unit_id = '0e2f199f-a4b2-44b6-a7b1-506757b13898',
    updated_at = NOW()
WHERE unit_id IS NULL OR unit_id != '0e2f199f-a4b2-44b6-a7b1-506757b13898';

-- Verify update
SELECT COUNT(*) as updated_records 
FROM public.users 
WHERE unit_id = '0e2f199f-a4b2-44b6-a7b1-506757b13898';

-- Show sample of updated records
SELECT id, full_name, role, unit_id, updated_at 
FROM public.users 
WHERE unit_id = '0e2f199f-a4b2-44b6-a7b1-506757b13898'
LIMIT 5;
