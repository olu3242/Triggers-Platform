/*
  # Add Missing RLS Policies

  This migration adds RLS policies for tables that have RLS enabled but no policies,
  which effectively blocks all access to the tables.

  ## Tables Updated
  - data_subscriptions (no user_id column - admin only access)
  - platform_fees (admin only - financial data)
  - recruitment_fees (admin only - financial data)

  ## Security
  - All policies restrict access to admins only for sensitive financial data
  - These tables contain business-critical financial information
*/

-- data_subscriptions policies (admin only - no user column)
CREATE POLICY "Admins can manage data subscriptions"
ON public.data_subscriptions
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

CREATE POLICY "Admins can view data subscriptions"
ON public.data_subscriptions
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
);

-- platform_fees policies (financial data - admin only)
CREATE POLICY "Admins can manage platform fees"
ON public.platform_fees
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

CREATE POLICY "Admins can view platform fees"
ON public.platform_fees
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
);

-- recruitment_fees policies (financial data - admin only)
CREATE POLICY "Admins can manage recruitment fees"
ON public.recruitment_fees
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

CREATE POLICY "Admins can view recruitment fees"
ON public.recruitment_fees
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
);
