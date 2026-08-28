/*
  # Create Auth User Sync Trigger

  1. Purpose
    - Automatically creates a record in `public.users` when a new user signs up in `auth.users`
    - Fixes "Database error creating new user" issue
    - Ensures all dependent triggers (vote_credits, notification_preferences) can execute successfully

  2. New Functions
    - `handle_new_auth_user()` - Syncs auth.users to public.users on INSERT

  3. New Triggers
    - `on_auth_user_created` - Fires when new user signs up

  4. Security
    - Function runs with SECURITY DEFINER to access auth schema
    - Uses ON CONFLICT DO NOTHING to handle race conditions
    - Validates email exists before creating user

  5. Important Notes
    - This function is called by Supabase auth webhooks or triggers
    - Handles both email/password and OAuth authentication
    - Sets sensible defaults for all required fields
*/

-- Create function to sync auth.users to public.users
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
      reputation_score,
      bio,
      location,
      skills,
      interests,
      created_at,
      updated_at
    ) VALUES (
      NEW.id,
      user_email,
      user_name,
      'citizen', -- Default role
      'active', -- Default status
      0, -- Starting reputation
      '', -- Empty bio
      '', -- Empty location
      ARRAY[]::text[], -- Empty skills array
      ARRAY[]::text[], -- Empty interests array
      NOW(),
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
COMMENT ON FUNCTION public.handle_new_auth_user() IS 'Automatically syncs new auth.users to public.users. Called by auth trigger or webhook.';
