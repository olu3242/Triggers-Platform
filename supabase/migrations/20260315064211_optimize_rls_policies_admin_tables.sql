/*
  # Optimize RLS Policies for Admin Tables

  This migration optimizes RLS policies by replacing direct auth function calls
  with SELECT subqueries. This prevents re-evaluation for each row and significantly
  improves query performance at scale.

  ## Tables Updated
  - admin_fix_runs
  - admin_fix_run_items
  - scheduled_jobs
  - automation_runs

  ## Performance Impact
  - Policies will evaluate auth functions once per query instead of per row
  - Significant performance improvement for queries returning many rows
  - Reduces database load during large table scans
*/

-- admin_fix_runs policies
DROP POLICY IF EXISTS "Only admins can insert fix runs" ON public.admin_fix_runs;
CREATE POLICY "Only admins can insert fix runs"
ON public.admin_fix_runs
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
);

DROP POLICY IF EXISTS "Only admins can view fix runs" ON public.admin_fix_runs;
CREATE POLICY "Only admins can view fix runs"
ON public.admin_fix_runs
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
);

-- admin_fix_run_items policies
DROP POLICY IF EXISTS "Only admins can insert fix run items" ON public.admin_fix_run_items;
CREATE POLICY "Only admins can insert fix run items"
ON public.admin_fix_run_items
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
);

DROP POLICY IF EXISTS "Only admins can view fix run items" ON public.admin_fix_run_items;
CREATE POLICY "Only admins can view fix run items"
ON public.admin_fix_run_items
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
);

-- scheduled_jobs policies
DROP POLICY IF EXISTS "Admin can manage scheduled jobs" ON public.scheduled_jobs;
CREATE POLICY "Admin can manage scheduled jobs"
ON public.scheduled_jobs
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
);

DROP POLICY IF EXISTS "Admin can view scheduled jobs" ON public.scheduled_jobs;
CREATE POLICY "Admin can view scheduled jobs"
ON public.scheduled_jobs
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
);

-- automation_runs policies
DROP POLICY IF EXISTS "Admin can manage automation runs" ON public.automation_runs;
CREATE POLICY "Admin can manage automation runs"
ON public.automation_runs
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
);

DROP POLICY IF EXISTS "Admin can view automation runs" ON public.automation_runs;
CREATE POLICY "Admin can view automation runs"
ON public.automation_runs
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
);
