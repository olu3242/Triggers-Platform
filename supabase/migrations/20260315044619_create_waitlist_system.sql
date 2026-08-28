/*
  # Create Waitlist System

  ## Overview
  Creates a waitlist system for users requesting platform access.

  ## New Tables
  
  ### `waitlist`
  - `id` (uuid, primary key) - Unique identifier for waitlist entry
  - `email` (text, unique) - User's email address
  - `name` (text) - User's full name
  - `role` (text) - Requested role (citizen, builder, executive, trigger_owner)
  - `organization` (text, optional) - Organization name if applicable
  - `reason` (text, optional) - Why they want to join
  - `referral_code` (text, optional) - Referral code if they have one
  - `status` (text) - Status of waitlist entry (pending, approved, rejected, invited)
  - `priority` (integer) - Priority score for approval (higher = more urgent)
  - `metadata` (jsonb) - Additional metadata
  - `invited_at` (timestamptz, optional) - When they were invited
  - `created_at` (timestamptz) - When they joined waitlist
  - `updated_at` (timestamptz) - Last update time

  ## Security
  - Enable RLS on `waitlist` table
  - Allow anyone to insert their own waitlist entry (public access for signup)
  - Only authenticated admins can view all entries
  - Users cannot view other waitlist entries

  ## Indexes
  - Index on email for fast lookups
  - Index on status for filtering
  - Index on created_at for chronological ordering
*/

-- Create waitlist table
CREATE TABLE IF NOT EXISTS waitlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  name text NOT NULL,
  role text NOT NULL CHECK (role IN ('citizen', 'builder', 'executive', 'trigger_owner')),
  organization text,
  reason text,
  referral_code text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'invited')),
  priority integer DEFAULT 0,
  metadata jsonb DEFAULT '{}'::jsonb,
  invited_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE waitlist ENABLE ROW LEVEL SECURITY;

-- Allow anyone to insert (public signup)
CREATE POLICY "Anyone can join waitlist"
  ON waitlist
  FOR INSERT
  TO anon
  WITH CHECK (true);

-- Only admins can view all entries
CREATE POLICY "Admins can view all waitlist entries"
  ON waitlist
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- Only admins can update entries
CREATE POLICY "Admins can update waitlist entries"
  ON waitlist
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_waitlist_email ON waitlist(email);
CREATE INDEX IF NOT EXISTS idx_waitlist_status ON waitlist(status);
CREATE INDEX IF NOT EXISTS idx_waitlist_created_at ON waitlist(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_waitlist_priority ON waitlist(priority DESC);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_waitlist_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_waitlist_updated_at
  BEFORE UPDATE ON waitlist
  FOR EACH ROW
  EXECUTE FUNCTION update_waitlist_updated_at();