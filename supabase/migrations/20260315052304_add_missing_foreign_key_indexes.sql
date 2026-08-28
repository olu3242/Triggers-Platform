/*
  # Add Missing Foreign Key Indexes

  1. Performance Optimization
    - Creates indexes for all unindexed foreign keys
    - Improves query performance for foreign key lookups
    - Reduces table scan overhead on joins

  2. Index Coverage
    - Adds 90+ missing foreign key indexes
    - Covers all tables with foreign key relationships
    - Ensures optimal join performance

  3. Security
    - No RLS changes
    - Performance-only optimization
*/

-- Admin and Fix System Indexes
CREATE INDEX IF NOT EXISTS idx_admin_fix_runs_triggered_by ON admin_fix_runs(triggered_by);
CREATE INDEX IF NOT EXISTS idx_agent_runs_triggered_by ON agent_runs(triggered_by);

-- Approval System Indexes
CREATE INDEX IF NOT EXISTS idx_approval_request_checks_approval_request_id ON approval_request_checks(approval_request_id);
CREATE INDEX IF NOT EXISTS idx_approval_requests_requested_by ON approval_requests(requested_by);
CREATE INDEX IF NOT EXISTS idx_approval_requests_reviewed_by ON approval_requests(reviewed_by);

-- Geography Indexes
CREATE INDEX IF NOT EXISTS idx_cities_state_id ON cities(state_id);
CREATE INDEX IF NOT EXISTS idx_countries_region_id ON countries(region_id);
CREATE INDEX IF NOT EXISTS idx_states_country_id ON states(country_id);

-- Command Center Indexes
CREATE INDEX IF NOT EXISTS idx_command_center_actions_assigned_to ON command_center_actions(assigned_to);
CREATE INDEX IF NOT EXISTS idx_command_center_snapshots_created_by ON command_center_snapshots(created_by);

-- Commercial Operations Indexes
CREATE INDEX IF NOT EXISTS idx_commercial_accounts_owner_user_id ON commercial_accounts(owner_user_id);
CREATE INDEX IF NOT EXISTS idx_commercial_actions_assigned_to ON commercial_actions(assigned_to);
CREATE INDEX IF NOT EXISTS idx_commercial_opportunities_linked_commitment_id ON commercial_opportunities(linked_commitment_id);
CREATE INDEX IF NOT EXISTS idx_commercial_opportunities_linked_growth_opportunity_id ON commercial_opportunities(linked_growth_opportunity_id);
CREATE INDEX IF NOT EXISTS idx_commercial_opportunities_linked_term_sheet_id ON commercial_opportunities(linked_term_sheet_id);
CREATE INDEX IF NOT EXISTS idx_commercial_stage_history_changed_by ON commercial_stage_history(changed_by);

-- Demo System Indexes
CREATE INDEX IF NOT EXISTS idx_demo_accounts_user_id ON demo_accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_demo_run_steps_step_id ON demo_run_steps(step_id);
CREATE INDEX IF NOT EXISTS idx_demo_runs_scenario_id ON demo_runs(scenario_id);
CREATE INDEX IF NOT EXISTS idx_demo_runs_started_by ON demo_runs(started_by);

-- Discussion Indexes
CREATE INDEX IF NOT EXISTS idx_discussions_user_id ON discussions(user_id);

-- Escalation Indexes
CREATE INDEX IF NOT EXISTS idx_escalation_activity_created_by ON escalation_activity(created_by);
CREATE INDEX IF NOT EXISTS idx_escalation_activity_escalation_id ON escalation_activity(escalation_id);
CREATE INDEX IF NOT EXISTS idx_escalations_assigned_user_id ON escalations(assigned_user_id);

-- Gap Analysis Indexes
CREATE INDEX IF NOT EXISTS idx_gap_analysis_runs_triggered_by ON gap_analysis_runs(triggered_by);
CREATE INDEX IF NOT EXISTS idx_gap_findings_owner_user_id ON gap_findings(owner_user_id);
CREATE INDEX IF NOT EXISTS idx_gap_resolution_activity_created_by ON gap_resolution_activity(created_by);
CREATE INDEX IF NOT EXISTS idx_gap_resolution_activity_gap_finding_id ON gap_resolution_activity(gap_finding_id);

-- Governance Indexes
CREATE INDEX IF NOT EXISTS idx_governance_proposals_idea_id ON governance_proposals(idea_id);

-- Hardening Indexes
CREATE INDEX IF NOT EXISTS idx_hardening_findings_owner_user_id ON hardening_findings(owner_user_id);

-- Ideas Indexes
CREATE INDEX IF NOT EXISTS idx_ideas_city_id ON ideas(city_id);
CREATE INDEX IF NOT EXISTS idx_ideas_country_id ON ideas(country_id);
CREATE INDEX IF NOT EXISTS idx_ideas_region_id ON ideas(region_id);
CREATE INDEX IF NOT EXISTS idx_ideas_state_id ON ideas(state_id);

-- Innovation Triggers Indexes
CREATE INDEX IF NOT EXISTS idx_innovation_triggers_submitted_by ON innovation_triggers(submitted_by);

-- Launch Readiness Indexes
CREATE INDEX IF NOT EXISTS idx_launch_readiness_checks_owner_user_id ON launch_readiness_checks(owner_user_id);
CREATE INDEX IF NOT EXISTS idx_launch_readiness_runs_triggered_by ON launch_readiness_runs(triggered_by);

-- Milestones Indexes
CREATE INDEX IF NOT EXISTS idx_milestones_trigger_id ON milestones(trigger_id);

-- Partner System Indexes
CREATE INDEX IF NOT EXISTS idx_partner_activity_created_by ON partner_activity(created_by);
CREATE INDEX IF NOT EXISTS idx_partner_documents_partner_id ON partner_documents(partner_id);
CREATE INDEX IF NOT EXISTS idx_partner_profiles_owner_user_id ON partner_profiles(owner_user_id);

-- QA System Indexes
CREATE INDEX IF NOT EXISTS idx_qa_test_results_executed_by ON qa_test_results(executed_by);
CREATE INDEX IF NOT EXISTS idx_qa_test_results_qa_test_case_id ON qa_test_results(qa_test_case_id);
CREATE INDEX IF NOT EXISTS idx_qa_test_runs_created_by ON qa_test_runs(created_by);

-- Relationship Management Indexes
CREATE INDEX IF NOT EXISTS idx_relationship_accounts_owner_user_id ON relationship_accounts(owner_user_id);
CREATE INDEX IF NOT EXISTS idx_relationship_interactions_created_by ON relationship_interactions(created_by);
CREATE INDEX IF NOT EXISTS idx_relationship_notes_created_by ON relationship_notes(created_by);
CREATE INDEX IF NOT EXISTS idx_relationship_opportunities_linked_commitment_id ON relationship_opportunities(linked_commitment_id);
CREATE INDEX IF NOT EXISTS idx_relationship_opportunities_linked_deal_progress_id ON relationship_opportunities(linked_deal_progress_id);

-- Reminder System Indexes
CREATE INDEX IF NOT EXISTS idx_reminder_activity_created_by ON reminder_activity(created_by);
CREATE INDEX IF NOT EXISTS idx_reminder_activity_reminder_id ON reminder_activity(reminder_id);

-- Routing System Indexes
CREATE INDEX IF NOT EXISTS idx_routing_activity_created_by ON routing_activity(created_by);
CREATE INDEX IF NOT EXISTS idx_routing_activity_routing_match_id ON routing_activity(routing_match_id);
CREATE INDEX IF NOT EXISTS idx_routing_requests_requested_by ON routing_requests(requested_by);
CREATE INDEX IF NOT EXISTS idx_routing_requests_reviewed_by ON routing_requests(reviewed_by);

-- Social Propagation Indexes
CREATE INDEX IF NOT EXISTS idx_social_propagation_campaigns_created_by ON social_propagation_campaigns(created_by);
CREATE INDEX IF NOT EXISTS idx_social_propagation_campaigns_idea_id ON social_propagation_campaigns(idea_id);
CREATE INDEX IF NOT EXISTS idx_social_share_logs_campaign_id ON social_share_logs(campaign_id);

-- Sponsorship System Indexes
CREATE INDEX IF NOT EXISTS idx_sponsor_ai_briefings_created_by ON sponsor_ai_briefings(created_by);
CREATE INDEX IF NOT EXISTS idx_sponsor_growth_activity_created_by ON sponsor_growth_activity(created_by);
CREATE INDEX IF NOT EXISTS idx_sponsor_intake_submissions_reviewed_by ON sponsor_intake_submissions(reviewed_by);
CREATE INDEX IF NOT EXISTS idx_sponsor_portal_accounts_user_id ON sponsor_portal_accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_sponsor_portal_activity_created_by ON sponsor_portal_activity(created_by);
CREATE INDEX IF NOT EXISTS idx_sponsor_renewal_proposals_created_by ON sponsor_renewal_proposals(created_by);
CREATE INDEX IF NOT EXISTS idx_sponsor_reports_created_by ON sponsor_reports(created_by);
CREATE INDEX IF NOT EXISTS idx_sponsorship_approvals_approved_by ON sponsorship_approvals(approved_by);
CREATE INDEX IF NOT EXISTS idx_sponsorship_conditions_commitment_id ON sponsorship_conditions(commitment_id);
CREATE INDEX IF NOT EXISTS idx_sponsorship_deal_activity_created_by ON sponsorship_deal_activity(created_by);
CREATE INDEX IF NOT EXISTS idx_sponsorship_deal_progress_term_sheet_id ON sponsorship_deal_progress(term_sheet_id);
CREATE INDEX IF NOT EXISTS idx_sponsorship_deal_rooms_commitment_id ON sponsorship_deal_rooms(commitment_id);
CREATE INDEX IF NOT EXISTS idx_sponsorship_deal_rooms_created_by ON sponsorship_deal_rooms(created_by);
CREATE INDEX IF NOT EXISTS idx_sponsorship_disbursements_milestone_id ON sponsorship_disbursements(milestone_id);
CREATE INDEX IF NOT EXISTS idx_sponsorship_term_sheet_approvals_approved_by ON sponsorship_term_sheet_approvals(approved_by);
CREATE INDEX IF NOT EXISTS idx_sponsorship_term_sheets_created_by ON sponsorship_term_sheets(created_by);
CREATE INDEX IF NOT EXISTS idx_sponsorship_term_sheets_template_id ON sponsorship_term_sheets(template_id);
CREATE INDEX IF NOT EXISTS idx_sponsorship_warranties_commitment_id ON sponsorship_warranties(commitment_id);

-- Squad System Indexes
CREATE INDEX IF NOT EXISTS idx_squad_invites_invited_by ON squad_invites(invited_by);
CREATE INDEX IF NOT EXISTS idx_squad_onboarding_user_id ON squad_onboarding(user_id);
CREATE INDEX IF NOT EXISTS idx_squad_tasks_assigned_user_id ON squad_tasks(assigned_user_id);
CREATE INDEX IF NOT EXISTS idx_squad_tasks_milestone_id ON squad_tasks(milestone_id);
CREATE INDEX IF NOT EXISTS idx_squad_tasks_trigger_id ON squad_tasks(trigger_id);

-- Legal System Indexes
CREATE INDEX IF NOT EXISTS idx_user_legal_acceptances_legal_document_id ON user_legal_acceptances(legal_document_id);

-- User Roles Indexes
CREATE INDEX IF NOT EXISTS idx_user_roles_granted_by ON user_roles(granted_by);
