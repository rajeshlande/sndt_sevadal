-- Create profiles for existing users who don't have one
INSERT INTO public.profiles (id, full_name, avatar_url)
SELECT 
    id,
    COALESCE(
        raw_user_meta_data->>'full_name',
        email::text
    ),
    raw_user_meta_data->>'avatar_url'
FROM auth.users u
WHERE NOT EXISTS (
    SELECT 1 
    FROM public.profiles p 
    WHERE p.id = u.id
);

-- Add a policy to allow users to insert their own profile
CREATE POLICY "Users can insert their own profile"
    ON public.profiles
    FOR INSERT
    WITH CHECK (auth.uid() = id); 