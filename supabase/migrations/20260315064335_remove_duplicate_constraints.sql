/*
  # Remove Duplicate Constraints

  This migration removes duplicate unique constraints that provide identical functionality.
  The squads table has two identical unique constraints on (trigger_id, user_id).

  ## Constraints Removed
  - squads_trigger_id_user_id_key (duplicate of squads_trigger_user_unique)

  ## Performance Impact
  - Reduced index storage overhead
  - Faster INSERT/UPDATE operations on squads table
  - Maintains data integrity with remaining constraint
*/

-- Remove the duplicate unique constraint
-- Keep squads_trigger_user_unique as it has a more descriptive name
ALTER TABLE public.squads
DROP CONSTRAINT IF EXISTS squads_trigger_id_user_id_key;
