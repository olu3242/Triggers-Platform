/*
  # Add Refinement Tracking to Ideas Table
  
  1. New Columns
    - `refinement_status` (text) - Tracks refinement lifecycle: 'none', 'needs_refinement', 'refined', 'resubmitted'
    - `last_refined_at` (timestamp) - Timestamp of last refinement
    
  2. Purpose
    - Enable tracking of idea refinement status
    - Support Momentum Recovery Banner display
    - Allow automated refinement workflow
    
  3. Default Values
    - refinement_status defaults to 'none'
    - last_refined_at is null until first refinement
    
  4. Safety
    - Uses IF NOT EXISTS to prevent errors on re-run
    - Non-breaking: only adds new columns
*/

-- Add refinement status tracking columns
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ideas' AND column_name = 'refinement_status'
  ) THEN
    ALTER TABLE ideas ADD COLUMN refinement_status text DEFAULT 'none';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ideas' AND column_name = 'last_refined_at'
  ) THEN
    ALTER TABLE ideas ADD COLUMN last_refined_at timestamptz;
  END IF;
END $$;

-- Add check constraint for valid refinement statuses
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'ideas_refinement_status_check'
  ) THEN
    ALTER TABLE ideas
    ADD CONSTRAINT ideas_refinement_status_check
    CHECK (refinement_status IN ('none', 'needs_refinement', 'refined', 'resubmitted'));
  END IF;
END $$;

-- Create index for filtering by refinement status
CREATE INDEX IF NOT EXISTS idx_ideas_refinement_status ON ideas(refinement_status)
WHERE refinement_status != 'none';
