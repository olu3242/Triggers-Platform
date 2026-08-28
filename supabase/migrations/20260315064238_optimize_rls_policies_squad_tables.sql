/*
  # Optimize RLS Policies for Squad Tables

  Optimizes RLS policies for squad-related tables by using SELECT subqueries
  instead of direct auth function calls.

  ## Tables Updated
  - squad_invites
  - squad_criteria
  - squad_required_roles
  - squad_required_skills
  - squad_preferred_languages
  - squad_candidate_matches
  - milestones
  - squad_tasks
  - squad_onboarding

  ## Performance Impact
  - One-time auth evaluation per query instead of per row
  - Improved performance for multi-row queries
*/

-- squad_invites policies
DROP POLICY IF EXISTS "Authorized users can manage squad invites" ON public.squad_invites;
CREATE POLICY "Authorized users can manage squad invites"
ON public.squad_invites
FOR ALL
TO authenticated
USING (
  invited_by = (SELECT auth.uid()) OR
  user_id = (SELECT auth.uid()) OR
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
)
WITH CHECK (
  invited_by = (SELECT auth.uid()) OR
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
);

DROP POLICY IF EXISTS "Users can view squad invites" ON public.squad_invites;
CREATE POLICY "Users can view squad invites"
ON public.squad_invites
FOR SELECT
TO authenticated
USING (
  user_id = (SELECT auth.uid()) OR
  invited_by = (SELECT auth.uid()) OR
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
);

-- squad_criteria policies
DROP POLICY IF EXISTS "Trigger owners can manage squad criteria" ON public.squad_criteria;
CREATE POLICY "Trigger owners can manage squad criteria"
ON public.squad_criteria
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.innovation_triggers
    WHERE id = squad_criteria.trigger_id
    AND submitted_by = (SELECT auth.uid())
  ) OR
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.innovation_triggers
    WHERE id = squad_criteria.trigger_id
    AND submitted_by = (SELECT auth.uid())
  ) OR
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
);

-- squad_required_roles policies
DROP POLICY IF EXISTS "Trigger owners can manage required roles" ON public.squad_required_roles;
CREATE POLICY "Trigger owners can manage required roles"
ON public.squad_required_roles
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.innovation_triggers
    WHERE id = squad_required_roles.trigger_id
    AND submitted_by = (SELECT auth.uid())
  ) OR
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.innovation_triggers
    WHERE id = squad_required_roles.trigger_id
    AND submitted_by = (SELECT auth.uid())
  ) OR
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
);

-- squad_required_skills policies
DROP POLICY IF EXISTS "Trigger owners can manage required skills" ON public.squad_required_skills;
CREATE POLICY "Trigger owners can manage required skills"
ON public.squad_required_skills
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.innovation_triggers
    WHERE id = squad_required_skills.trigger_id
    AND submitted_by = (SELECT auth.uid())
  ) OR
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.innovation_triggers
    WHERE id = squad_required_skills.trigger_id
    AND submitted_by = (SELECT auth.uid())
  ) OR
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
);

-- squad_preferred_languages policies
DROP POLICY IF EXISTS "Trigger owners can manage preferred languages" ON public.squad_preferred_languages;
CREATE POLICY "Trigger owners can manage preferred languages"
ON public.squad_preferred_languages
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.innovation_triggers
    WHERE id = squad_preferred_languages.trigger_id
    AND submitted_by = (SELECT auth.uid())
  ) OR
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.innovation_triggers
    WHERE id = squad_preferred_languages.trigger_id
    AND submitted_by = (SELECT auth.uid())
  ) OR
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
);

-- squad_candidate_matches policies
DROP POLICY IF EXISTS "Users can view candidate matches" ON public.squad_candidate_matches;
CREATE POLICY "Users can view candidate matches"
ON public.squad_candidate_matches
FOR SELECT
TO authenticated
USING (
  user_id = (SELECT auth.uid()) OR
  EXISTS (
    SELECT 1 FROM public.innovation_triggers
    WHERE id = squad_candidate_matches.trigger_id
    AND submitted_by = (SELECT auth.uid())
  ) OR
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
);

-- milestones policies
DROP POLICY IF EXISTS "Trigger owners can manage milestones" ON public.milestones;
CREATE POLICY "Trigger owners can manage milestones"
ON public.milestones
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.innovation_triggers
    WHERE id = milestones.trigger_id
    AND submitted_by = (SELECT auth.uid())
  ) OR
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.innovation_triggers
    WHERE id = milestones.trigger_id
    AND submitted_by = (SELECT auth.uid())
  ) OR
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
);

-- squad_tasks policies
DROP POLICY IF EXISTS "Squad members can update their own tasks" ON public.squad_tasks;
CREATE POLICY "Squad members can update their own tasks"
ON public.squad_tasks
FOR UPDATE
TO authenticated
USING (assigned_user_id = (SELECT auth.uid()))
WITH CHECK (assigned_user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users can view squad tasks for their triggers" ON public.squad_tasks;
CREATE POLICY "Users can view squad tasks for their triggers"
ON public.squad_tasks
FOR SELECT
TO authenticated
USING (
  assigned_user_id = (SELECT auth.uid()) OR
  EXISTS (
    SELECT 1 FROM public.innovation_triggers
    WHERE id = squad_tasks.trigger_id
    AND submitted_by = (SELECT auth.uid())
  ) OR
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
);

-- squad_onboarding policies
DROP POLICY IF EXISTS "Users can update their own onboarding" ON public.squad_onboarding;
CREATE POLICY "Users can update their own onboarding"
ON public.squad_onboarding
FOR UPDATE
TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users can view their own onboarding" ON public.squad_onboarding;
CREATE POLICY "Users can view their own onboarding"
ON public.squad_onboarding
FOR SELECT
TO authenticated
USING (
  user_id = (SELECT auth.uid()) OR
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
    AND role = 'admin'
  )
);
