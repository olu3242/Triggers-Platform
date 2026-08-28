/*
  # Add Squad Invite Response Support

  1. Safe Extensions
    - Add `responded_at` to squad_invites for tracking response time
    - Add `message` to squad_invites for optional response messages
    - Add unique constraint to prevent duplicate squad memberships

  2. Notes
    - Non-breaking additions only
    - Existing data preserved
    - Supports accept/decline workflow
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'squad_invites' AND column_name = 'responded_at'
  ) THEN
    ALTER TABLE squad_invites ADD COLUMN responded_at timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'squad_invites' AND column_name = 'message'
  ) THEN
    ALTER TABLE squad_invites ADD COLUMN message text;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS squads_trigger_user_unique
ON squads (trigger_id, user_id);
