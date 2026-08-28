/*
  # Fix Auth User Sync Trigger

  1. Purpose
    - Updates the handle_new_auth_user function to match actual users table schema
    - Fixes column name mismatches (reputation_score -> reputation)
    - Removes non-existent columns (bio, location, interests, updated_at)

  2. Changes
    - DROP and recreate handle_new_auth_user function with correct columns
    - Uses actual schema: id, email, name, skills, reputation, role, status, created_at, languages, availability_status, chapter_id
*/

-- Drop and recreate function with correct schema
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  user_email text;
  user_name text;
  auth_provider text;
BEGIN
  -- Extract email from new auth user
  user_email := NEW.email;
  
  -- Extract name from metadata if available
  user_name := COALESCE(
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'name',
    NEW.raw_user_meta_data->>'display_name',
    split_part(user_email, '@', 1)
  );
  
  -- Detect auth provider
  auth_provider := COALESCE(
    NEW.raw_app_meta_data->>'provider',
    NEW.raw_user_meta_data->>'provider',
    'email'
  );
  
  -- Insert into public.users (only if email exists)
  IF user_email IS NOT NULL THEN
    INSERT INTO public.users (
      id,
      email,
      name,
      role,
      status,
      reputation,
      skills,
      languages,
      availability_status,
      created_at
    ) VALUES (
      NEW.id,
      user_email,
      user_name,
      'citizen', -- Default role
      'active', -- Default status
      0, -- Starting reputation
      ARRAY[]::text[], -- Empty skills array
      ARRAY[]::text[], -- Empty languages array
      'available', -- Default availability
      NOW()
    )
    ON CONFLICT (id) DO NOTHING; -- Handle race conditions
    
    -- Log successful sync (only visible in database logs)
    RAISE LOG 'Synced auth user % to public.users (provider: %)', NEW.id, auth_provider;
  ELSE
    -- Log warning for missing email
    RAISE WARNING 'Auth user % has no email, skipping public.users sync', NEW.id;
  END IF;
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail the auth signup
    RAISE WARNING 'Error syncing user % to public.users: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$;

-- Add helpful comment
COMMENT ON FUNCTION public.handle_new_auth_user() IS 'Automatically syncs new auth.users to public.users with correct schema. Called by auth trigger or webhook.';
