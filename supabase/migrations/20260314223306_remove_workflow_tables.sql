/*
  # Remove Workflow Tables

  ## Overview
  This migration removes all workflow-related tables as they don't belong in the TRIGGERS innovation platform.

  ## Changes
  - Drops execution_logs table
  - Drops executions table
  - Drops actions table
  - Drops triggers table (the automation triggers, not innovation triggers)
  - Drops workflows table

  ## Note
  The correct tables for the platform are:
  - ideas (base ideas submitted)
  - innovation_triggers (ideas that become active projects)
  - squads (team members)
  - votes, discussions, etc.
*/

DROP TABLE IF EXISTS execution_logs CASCADE;
DROP TABLE IF EXISTS executions CASCADE;
DROP TABLE IF EXISTS actions CASCADE;
DROP TABLE IF EXISTS triggers CASCADE;
DROP TABLE IF EXISTS workflows CASCADE;