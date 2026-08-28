/* Restore the public profile dependency required by ideas.submitted_by without weakening RLS. */
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.email IS NOT NULL THEN
    INSERT INTO public.users (id, email, name, role, status, reputation, skills, created_at)
    VALUES (
      NEW.id,
      NEW.email,
      COALESCE(
        NEW.raw_user_meta_data->>'full_name',
        NEW.raw_user_meta_data->>'name',
        NEW.raw_user_meta_data->>'display_name',
        split_part(NEW.email, '@', 1)
      ),
      'citizen',
      'active',
      0,
      ARRAY[]::text[],
      now()
    )
    ON CONFLICT (id) DO NOTHING;
  END IF;
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING 'Error syncing auth user % to public.users: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

INSERT INTO public.users (id, email, name, role, status, reputation, skills, created_at)
SELECT
  auth_user.id,
  auth_user.email,
  COALESCE(
    auth_user.raw_user_meta_data->>'full_name',
    auth_user.raw_user_meta_data->>'name',
    auth_user.raw_user_meta_data->>'display_name',
    split_part(auth_user.email, '@', 1)
  ),
  'citizen',
  'active',
  0,
  ARRAY[]::text[],
  COALESCE(auth_user.created_at, now())
FROM auth.users AS auth_user
WHERE auth_user.email IS NOT NULL
ON CONFLICT (id) DO NOTHING;

UPDATE public.ideas SET category = 'idea' WHERE category IS NULL;
UPDATE public.ideas SET status = 'submitted' WHERE status IS NULL;

ALTER TABLE public.ideas
  ALTER COLUMN category SET DEFAULT 'idea',
  ALTER COLUMN category SET NOT NULL,
  ALTER COLUMN status SET NOT NULL;

ALTER TABLE public.ideas
  DROP CONSTRAINT IF EXISTS ideas_title_length_check,
  DROP CONSTRAINT IF EXISTS ideas_description_length_check,
  DROP CONSTRAINT IF EXISTS ideas_category_check,
  DROP CONSTRAINT IF EXISTS ideas_status_check;

ALTER TABLE public.ideas
  ADD CONSTRAINT ideas_title_length_check
    CHECK (char_length(btrim(title)) BETWEEN 3 AND 120) NOT VALID,
  ADD CONSTRAINT ideas_description_length_check
    CHECK (char_length(btrim(description)) BETWEEN 10 AND 5000) NOT VALID,
  ADD CONSTRAINT ideas_category_check
    CHECK (category IN ('idea', 'mobilization', 'build', 'knowledge', 'civic', 'crisis')) NOT VALID,
  ADD CONSTRAINT ideas_status_check
    CHECK (status IN ('submitted', 'triggered', 'active_trigger')) NOT VALID;
