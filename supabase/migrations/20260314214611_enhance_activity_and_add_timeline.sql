/*
  # Enhance Activity Feed and Add Timeline

  1. Changes to activity_feed
    - Add user_id column
    - Add metadata column for additional data

  2. New trigger_timeline table
    - id, trigger_id, event_type, message, user_id, metadata, created_at

  3. Security
    - Maintain RLS policies
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'activity_feed' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE activity_feed ADD COLUMN user_id uuid;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'activity_feed' AND column_name = 'metadata'
  ) THEN
    ALTER TABLE activity_feed ADD COLUMN metadata jsonb DEFAULT '{}'::jsonb;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS trigger_timeline (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trigger_id uuid,
  event_type text NOT NULL,
  message text NOT NULL,
  user_id uuid,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS trigger_timeline_trigger_id_idx ON trigger_timeline(trigger_id);
CREATE INDEX IF NOT EXISTS trigger_timeline_created_at_idx ON trigger_timeline(created_at DESC);

ALTER TABLE trigger_timeline ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read trigger timeline"
  ON trigger_timeline
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create timeline events"
  ON trigger_timeline
  FOR INSERT
  TO authenticated
  WITH CHECK (true);
