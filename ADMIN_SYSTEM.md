# TRIGGERS Admin System Documentation

## Overview

The TRIGGERS platform now includes a comprehensive Admin Command Center with three main sections:
1. **Automation Center** - Control and monitor platform automations
2. **Platform Health Check** - Diagnostic console for data integrity
3. **Fix Center** - Operational repair tools

## Access

Admin access is restricted to users with `role = 'admin'` in the `users` table.

To access the Admin Dashboard:
1. User must have admin role
2. Navigate to the Admin section via the navbar (visible only to admins)
3. Admin button appears in the navigation menu once authenticated

## Features Implemented

### 1. Automation Center
**Location:** `/src/components/Admin/AutomationCenter.tsx`

Monitor and control 9 automation engines:
- Momentum Engine
- Trigger Activation Engine
- AI Refinement Engine
- Notification Engine
- Reputation Engine
- Moderation Engine
- Scheduled Jobs
- Geography Sync Engine
- Funding Engine

Each automation shows:
- Status badge (healthy/warning/error/disabled)
- Last run timestamp
- Enable/disable toggle
- Run now button

### 2. Platform Health Check
**Location:** `/src/components/Admin/HealthCheck.tsx`

**Edge Function:** `run-health-check`

Performs comprehensive platform diagnostics:
- Overall health score (0-100)
- Checks passed count
- Warning and critical issue counts
- Categorized issue detection

**Current Health Checks:**
- Ideas missing impact_score
- Triggers missing timeline entries
- Ideas needing refinement suggestions
- Ideas missing location data

**Database Tables:**
- `platform_health_checks` - Stores health check run results
- `platform_health_issues` - Stores individual detected issues

### 3. Fix Center
**Location:** `/src/components/Admin/FixCenter.tsx`

**Edge Functions:**
- `run-fix-momentum` - Recalculates momentum scores
- `run-fix-reputation` - Recalculates reputation and rebuilds leaderboard

18 fix operations across 9 categories:
- Momentum & Voting
- Trigger Activation
- Refinement
- Notifications
- Reputation
- Funding
- Geography
- Moderation
- System Jobs

**Safe vs Manual Review:**
- Safe fixes run automatically without confirmation
- Manual review fixes require admin confirmation

**Database Tables:**
- `admin_fix_runs` - Tracks fix operation execution
- `admin_fix_run_items` - Stores details of items processed

## Database Schema

### New Tables Created

#### `platform_health_checks`
Tracks health check execution and results
- Overall status and score
- Issue counts by severity
- Summary metadata

#### `platform_health_issues`
Individual issues detected during health checks
- Category and severity
- Issue description
- Metadata with affected record counts

#### `admin_fix_runs`
Fix operation execution tracking
- Fix type and category
- Status and records affected
- Triggered by admin user

#### `admin_fix_run_items`
Detailed item-level fix tracking
- Entity type and ID
- Action taken
- Success/error status

## Security

All admin tables have Row Level Security (RLS) enabled:
- Only users with `role = 'admin'` can access
- Separate policies for SELECT and INSERT operations
- Admin validation in Edge Functions

## Edge Functions Deployed

### `run-health-check`
Performs platform-wide health diagnostics
- Scans ideas, triggers, refinements, geography
- Calculates health score
- Stores results in database
- Returns detailed issue list

### `run-fix-momentum`
Recalculates momentum scores for all ideas
- Formula: (upward_triggers * 2) - try_again_triggers
- Updates all ideas
- Tracks execution in admin_fix_runs

### `run-fix-reputation`
Recalculates reputation and rebuilds leaderboard
- Awards points for:
  - Upward triggers received: +1
  - Created triggers: +100
  - Squad contributions: +20
- Rebuilds leaderboard with current rankings

## Custom Hooks

### `useAdminOperations`
**Location:** `/src/hooks/useAdminOperations.ts`

Provides admin operation functions:
- `runHealthCheck()` - Executes health check
- `runFixMomentum()` - Runs momentum recalculation
- `runFixReputation()` - Runs reputation recalculation
- Handles loading states and errors

## UI Components

### `AdminLayout`
**Location:** `/src/components/Admin/AdminLayout.tsx`

Base layout wrapper with:
- Header with admin branding
- View navigation tabs
- Back to dashboard button

### `AdminDashboard`
**Location:** `/src/components/Admin/AdminDashboard.tsx`

Main admin container:
- Checks admin access
- Routes between automation/health/fix views
- Shows access denied for non-admins

## Integration Points

### Navbar Update
**Location:** `/src/components/Dashboard/Navbar.tsx`

- Checks user role on auth
- Conditionally displays Admin nav item
- Only visible to admin users

### Dashboard Integration
**Location:** `/src/components/Dashboard/Dashboard.tsx`

- Added admin view case
- Renders AdminDashboard component
- Passes back navigation handler

## Future Enhancements

Additional fix operations to implement:
- Generate missing refinement suggestions
- Retry failed notifications
- Scan eligible ideas for activation
- Repair trigger timelines
- Sync funding totals
- Geography data validation
- Safety and moderation scans

Additional health checks to add:
- Failed edge function runs
- Duplicate vote detection
- Missing user profiles
- Stale automation jobs
- Unresolved moderation reports
- Challenge deadline tracking

## Usage Notes

1. **Setting Admin Role:**
   ```sql
   UPDATE users SET role = 'admin' WHERE email = 'your-email@example.com';
   ```

2. **Running Health Check:**
   - Navigate to Admin → Health Check
   - Click "Run Health Check"
   - View detected issues
   - Click "Fix Now" on individual issues

3. **Running Fixes:**
   - Navigate to Admin → Fix Center
   - Select fix category
   - Click "Run Fix" on individual operations
   - Or use "Run All Safe Fixes" for batch execution

4. **Monitoring Automations:**
   - Navigate to Admin → Automation
   - View status of all engines
   - Enable/disable individual automations
   - Manually trigger automation runs

## Build Status

✅ All components compile successfully
✅ TypeScript validation passes
✅ Edge Functions deployed
✅ Database migrations applied
✅ RLS policies configured
