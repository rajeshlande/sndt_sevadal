-- Update all records in sevadal_members table to set unit_id to the specified value
UPDATE public.sevadal_members 
SET unit_id = '0e2f199f-a4b2-44b6-a7b1-506757b13898',
    updated_at = NOW()
WHERE unit_id IS NULL OR unit_id != '0e2f199f-a4b2-44b6-a7b1-506757b13898';

-- Verify the update
SELECT COUNT(*) as updated_records 
FROM public.sevadal_members 
WHERE unit_id = '0e2f199f-a4b2-44b6-a7b1-506757b13898';

-- Show sample of updated records
SELECT id, full_name, unit_id, updated_at 
FROM public.sevadal_members 
WHERE unit_id = '0e2f199f-a4b2-44b6-a7b1-506757b13898'
LIMIT 5;
