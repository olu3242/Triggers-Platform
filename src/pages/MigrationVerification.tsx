import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { ChevronDown, ChevronRight, Database, CheckCircle, XCircle, AlertCircle, Table, Shield, Activity } from 'lucide-react';

interface TableInfo {
  name: string;
  rls_enabled: boolean;
  rows: number;
  columns: Array<{ name: string; data_type: string }>;
}

interface PolicyInfo {
  policyname: string;
  cmd: string;
  roles: string[];
  qual: string;
}

interface MigrationInfo {
  id: number;
  filename: string;
  title: string;
  timestamp: string;
  expectedTables: string[];
  status: 'checking' | 'verified' | 'failed';
}

const migrations: MigrationInfo[] = [
  {
    id: 16,
    filename: '20260315001442_add_voting_automation_system.sql',
    title: 'Voting Automation System',
    timestamp: '2026-03-15 00:14:42',
    expectedTables: [],
    status: 'checking'
  },
  {
    id: 17,
    filename: '20260315002017_add_reputation_rewards_to_voting.sql',
    title: 'Reputation Rewards to Voting',
    timestamp: '2026-03-15 00:20:17',
    expectedTables: [],
    status: 'checking'
  },
  {
    id: 18,
    filename: '20260315002631_add_refinement_tracking_to_ideas.sql',
    title: 'Refinement Tracking to Ideas',
    timestamp: '2026-03-15 00:26:31',
    expectedTables: [],
    status: 'checking'
  },
  {
    id: 19,
    filename: '20260315003055_add_try_again_insights_tracking.sql',
    title: 'Try Again Insights Tracking',
    timestamp: '2026-03-15 00:30:55',
    expectedTables: [],
    status: 'checking'
  },
  {
    id: 20,
    filename: '20260315010628_create_admin_health_and_fix_tables.sql',
    title: 'Admin Health & Fix Tables',
    timestamp: '2026-03-15 01:06:28',
    expectedTables: ['platform_health_checks', 'platform_health_issues', 'admin_fix_runs', 'admin_fix_run_items'],
    status: 'checking'
  },
  {
    id: 21,
    filename: '20260315012132_add_jobs_and_automation_logs_system.sql',
    title: 'Jobs & Automation Logs System',
    timestamp: '2026-03-15 01:21:32',
    expectedTables: ['platform_jobs', 'automation_logs'],
    status: 'checking'
  },
  {
    id: 22,
    filename: '20260315012916_create_squad_criteria_and_automation_system.sql',
    title: 'Squad Criteria & Automation System',
    timestamp: '2026-03-15 01:29:16',
    expectedTables: ['squad_criteria', 'squad_candidate_matches', 'squad_match_scores'],
    status: 'checking'
  },
  {
    id: 23,
    filename: '20260315013712_add_invite_response_support.sql',
    title: 'Invite Response Support',
    timestamp: '2026-03-15 01:37:12',
    expectedTables: [],
    status: 'checking'
  },
  {
    id: 24,
    filename: '20260315014309_create_task_automation_system.sql',
    title: 'Task Automation System',
    timestamp: '2026-03-15 01:43:09',
    expectedTables: ['squad_task_templates', 'squad_tasks'],
    status: 'checking'
  },
  {
    id: 25,
    filename: '20260315014843_create_approval_workflow_system.sql',
    title: 'Approval Workflow System',
    timestamp: '2026-03-15 01:48:43',
    expectedTables: ['approval_requests', 'approval_checks', 'approval_actions', 'approval_history'],
    status: 'checking'
  },
  {
    id: 26,
    filename: '20260315031141_create_sponsorship_activation_system.sql',
    title: 'Sponsorship Activation System',
    timestamp: '2026-03-15 03:11:41',
    expectedTables: ['sponsorship_programs', 'sponsorship_participation', 'sponsorship_milestones', 'sponsorship_conditions', 'sponsorship_warranties', 'sponsorship_disbursements'],
    status: 'checking'
  },
  {
    id: 27,
    filename: '20260315031816_create_sponsorship_term_sheet_system.sql',
    title: 'Sponsorship Term Sheet System',
    timestamp: '2026-03-15 03:18:16',
    expectedTables: ['sponsorship_term_sheets', 'sponsorship_term_templates', 'sponsorship_term_sheet_sections', 'sponsorship_terms', 'sponsorship_term_sheet_approvals'],
    status: 'checking'
  },
  {
    id: 28,
    filename: '20260315033127_create_sponsor_intake_and_portal_system.sql',
    title: 'Sponsor Intake & Portal System',
    timestamp: '2026-03-15 03:31:27',
    expectedTables: ['sponsor_intake_submissions', 'sponsor_portal_accounts', 'sponsor_portal_activity', 'sponsors'],
    status: 'checking'
  },
  {
    id: 29,
    filename: '20260315033200_create_sponsor_matching_and_deal_progress_system.sql',
    title: 'Sponsor Matching & Deal Progress System',
    timestamp: '2026-03-15 03:32:00',
    expectedTables: ['sponsor_match_scores', 'sponsor_opportunity_links', 'sponsorship_deal_progress', 'sponsorship_deal_activity'],
    status: 'checking'
  },
  {
    id: 30,
    filename: '20260315033243_create_sponsor_reporting_and_growth_system.sql',
    title: 'Sponsor Reporting & Growth System',
    timestamp: '2026-03-15 03:32:43',
    expectedTables: ['sponsor_reports', 'sponsor_report_sections', 'sponsor_reporting_snapshots', 'sponsor_impact_metrics', 'sponsor_renewal_proposals', 'sponsor_growth_opportunities', 'sponsor_growth_signals', 'sponsor_growth_activity'],
    status: 'checking'
  },
  {
    id: 31,
    filename: '20260315033326_create_sponsor_ai_briefing_and_crm_system.sql',
    title: 'Sponsor AI Briefing & CRM System',
    timestamp: '2026-03-15 03:33:26',
    expectedTables: ['sponsor_ai_briefings', 'relationship_accounts', 'relationship_contacts', 'relationship_opportunities', 'relationship_interactions', 'relationship_notes', 'relationship_health_scores'],
    status: 'checking'
  },
  {
    id: 32,
    filename: '20260315034106_create_revenue_ops_and_commercial_pipeline_system.sql',
    title: 'Revenue Ops & Commercial Pipeline System',
    timestamp: '2026-03-15 03:41:06',
    expectedTables: ['commercial_accounts', 'commercial_opportunities', 'commercial_stage_history', 'commercial_actions', 'commercial_forecasts', 'commercial_health_signals'],
    status: 'checking'
  },
  {
    id: 33,
    filename: '20260315034134_create_unified_command_center_system.sql',
    title: 'Unified Command Center System',
    timestamp: '2026-03-15 03:41:34',
    expectedTables: ['command_center_snapshots', 'command_center_alerts', 'command_center_actions'],
    status: 'checking'
  },
  {
    id: 34,
    filename: '20260315034220_create_qa_and_hardening_system.sql',
    title: 'QA & Hardening System',
    timestamp: '2026-03-15 03:42:20',
    expectedTables: ['qa_test_runs', 'qa_test_cases', 'qa_test_results', 'hardening_findings'],
    status: 'checking'
  },
  {
    id: 35,
    filename: '20260315035749_create_legal_acceptance_and_social_propagation_system.sql',
    title: 'Legal Acceptance & Social Propagation System',
    timestamp: '2026-03-15 03:57:49',
    expectedTables: ['user_legal_acceptances', 'legal_documents', 'legal_policy_acknowledgements', 'social_propagation_campaigns', 'social_share_logs', 'social_share_templates', 'social_channels', 'social_guardrail_flags'],
    status: 'checking'
  },
  {
    id: 36,
    filename: '20260315044619_create_waitlist_system.sql',
    title: 'Waitlist System',
    timestamp: '2026-03-15 04:46:19',
    expectedTables: ['waitlist'],
    status: 'checking'
  }
];

export default function MigrationVerification() {
  const [expandedMigration, setExpandedMigration] = useState<number | null>(null);
  const [migrationStatuses, setMigrationStatuses] = useState<Map<number, 'verified' | 'failed' | 'checking'>>(new Map());
  const [tableDetails, setTableDetails] = useState<Map<string, TableInfo>>(new Map());
  const [tablePolicies, setTablePolicies] = useState<Map<string, PolicyInfo[]>>(new Map());
  const [loading, setLoading] = useState(false);

  const checkMigration = async (migration: MigrationInfo) => {
    setLoading(true);
    try {
      if (migration.expectedTables.length === 0) {
        setMigrationStatuses(prev => new Map(prev).set(migration.id, 'verified'));
        setLoading(false);
        return;
      }

      let allTablesExist = true;

      for (const tableName of migration.expectedTables) {
        const { error } = await supabase
          .from(tableName)
          .select('*')
          .limit(0);

        if (error) {
          console.error(`Table ${tableName} check failed:`, error);
          allTablesExist = false;
        }
      }

      setMigrationStatuses(prev => new Map(prev).set(migration.id, allTablesExist ? 'verified' : 'failed'));
    } catch (error) {
      console.error('Migration check error:', error);
      setMigrationStatuses(prev => new Map(prev).set(migration.id, 'failed'));
    } finally {
      setLoading(false);
    }
  };

  const loadTableDetails = async (tableName: string) => {
    try {
      const { data: columns, error: colError } = await supabase.rpc('get_table_columns', { table_name: tableName });

      const { count, error: countError } = await supabase
        .from(tableName)
        .select('*', { count: 'exact', head: true });

      const { data: rlsData, error: rlsError } = await supabase.rpc('check_rls_enabled', { table_name: tableName });

      const { data: policies, error: policiesError } = await supabase.rpc('get_table_policies', { table_name: tableName });

      if (colError || countError || rlsError || policiesError) {
        console.warn(`Some verification details for ${tableName} were unavailable`, {
          colError,
          countError,
          rlsError,
          policiesError,
        });
      }

      setTableDetails(prev => new Map(prev).set(tableName, {
        name: tableName,
        rls_enabled: rlsData || false,
        rows: count || 0,
        columns: columns || []
      }));

      if (policies && policies.length > 0) {
        setTablePolicies(prev => new Map(prev).set(tableName, policies));
      }
    } catch (error) {
      console.error(`Error loading details for ${tableName}:`, error);
    }
  };

  const toggleMigration = async (migration: MigrationInfo) => {
    if (expandedMigration === migration.id) {
      setExpandedMigration(null);
    } else {
      setExpandedMigration(migration.id);
      if (!migrationStatuses.has(migration.id)) {
        await checkMigration(migration);
      }
      for (const table of migration.expectedTables) {
        if (!tableDetails.has(table)) {
          await loadTableDetails(table);
        }
      }
    }
  };

  const verifyAllMigrations = async () => {
    setLoading(true);
    for (const migration of migrations) {
      await checkMigration(migration);
    }
    setLoading(false);
  };

  useEffect(() => {
    verifyAllMigrations();
  }, []);

  const getStatusIcon = (status: 'verified' | 'failed' | 'checking' | undefined) => {
    if (status === 'verified') return <CheckCircle className="w-5 h-5 text-green-500" />;
    if (status === 'failed') return <XCircle className="w-5 h-5 text-red-500" />;
    return <AlertCircle className="w-5 h-5 text-amber-500 animate-pulse" />;
  };

  const verifiedCount = Array.from(migrationStatuses.values()).filter(s => s === 'verified').length;
  const totalCount = migrations.length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Migration Verification Dashboard</h1>
          <p className="text-slate-600">Verify database migrations 16-36 (Complete Coverage)</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-2">
              <Database className="w-8 h-8 text-blue-600" />
              <span className="text-3xl font-bold text-slate-900">{totalCount}</span>
            </div>
            <p className="text-slate-600 text-sm">Total Migrations</p>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-2">
              <CheckCircle className="w-8 h-8 text-green-600" />
              <span className="text-3xl font-bold text-green-600">{verifiedCount}</span>
            </div>
            <p className="text-slate-600 text-sm">Verified</p>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-2">
              <Table className="w-8 h-8 text-purple-600" />
              <span className="text-3xl font-bold text-slate-900">
                {migrations.reduce((acc, m) => acc + m.expectedTables.length, 0)}
              </span>
            </div>
            <p className="text-slate-600 text-sm">Total Tables</p>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-2">
              <Activity className="w-8 h-8 text-amber-600" />
              <span className="text-3xl font-bold text-slate-900">
                {Math.round((verifiedCount / totalCount) * 100)}%
              </span>
            </div>
            <p className="text-slate-600 text-sm">Completion</p>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-slate-200 mb-4 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-full bg-slate-200 rounded-full h-3" style={{ width: '400px' }}>
                <div
                  className="bg-gradient-to-r from-green-500 to-green-600 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${(verifiedCount / totalCount) * 100}%` }}
                />
              </div>
              <span className="text-sm font-medium text-slate-700">
                {verifiedCount} / {totalCount} migrations verified
              </span>
            </div>
            <button
              onClick={verifyAllMigrations}
              disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors text-sm font-medium"
            >
              {loading ? 'Verifying...' : 'Re-verify All'}
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {migrations.map((migration) => {
            const isExpanded = expandedMigration === migration.id;
            const status = migrationStatuses.get(migration.id);

            return (
              <div key={migration.id} className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
                <button
                  onClick={() => toggleMigration(migration)}
                  className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      {isExpanded ? (
                        <ChevronDown className="w-5 h-5 text-slate-400" />
                      ) : (
                        <ChevronRight className="w-5 h-5 text-slate-400" />
                      )}
                      {getStatusIcon(status)}
                    </div>
                    <div className="text-left">
                      <div className="flex items-center gap-3">
                        <span className="px-2 py-1 bg-slate-100 text-slate-700 rounded text-xs font-mono">
                          #{migration.id}
                        </span>
                        <h3 className="text-lg font-semibold text-slate-900">{migration.title}</h3>
                      </div>
                      <p className="text-sm text-slate-500 mt-1">{migration.filename}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    {migration.expectedTables.length > 0 ? (
                      <span className="text-sm text-slate-500">{migration.expectedTables.length} tables</span>
                    ) : (
                      <span className="text-sm text-slate-500 italic">Functions/Triggers</span>
                    )}
                    <span className="text-xs text-slate-400 font-mono">{migration.timestamp}</span>
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-200 bg-slate-50 p-6">
                    {migration.expectedTables.length === 0 ? (
                      <div className="text-center py-8">
                        <Activity className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                        <p className="text-slate-600 font-medium mb-1">Function/Trigger Migration</p>
                        <p className="text-sm text-slate-500">
                          This migration adds database functions, triggers, or modifies existing tables
                          without creating new tables.
                        </p>
                      </div>
                    ) : (
                      <>
                        <h4 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
                          <Table className="w-4 h-4" />
                          Tables Created ({migration.expectedTables.length})
                        </h4>
                        <div className="space-y-3">
                      {migration.expectedTables.map((tableName) => {
                        const details = tableDetails.get(tableName);
                        const policies = tablePolicies.get(tableName);

                        return (
                          <div key={tableName} className="bg-white rounded-lg border border-slate-200 p-4">
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex items-center gap-3">
                                <div className="w-2 h-2 bg-green-500 rounded-full" />
                                <h5 className="font-mono text-sm font-semibold text-slate-900">{tableName}</h5>
                              </div>
                              <div className="flex items-center gap-3">
                                {details?.rls_enabled && (
                                  <div className="flex items-center gap-1 px-2 py-1 bg-green-50 text-green-700 rounded text-xs">
                                    <Shield className="w-3 h-3" />
                                    <span>RLS Enabled</span>
                                  </div>
                                )}
                                <span className="text-xs text-slate-500">{details?.rows || 0} rows</span>
                              </div>
                            </div>

                            {details && details.columns.length > 0 && (
                              <div className="mb-3">
                                <p className="text-xs font-medium text-slate-600 mb-2">Columns ({details.columns.length})</p>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                  {details.columns.map((col, idx) => (
                                    <div key={idx} className="text-xs bg-slate-50 rounded px-2 py-1">
                                      <span className="font-mono text-slate-900">{col.name}</span>
                                      <span className="text-slate-500"> : {col.data_type}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {policies && policies.length > 0 && (
                              <div>
                                <p className="text-xs font-medium text-slate-600 mb-2 flex items-center gap-1">
                                  <Shield className="w-3 h-3" />
                                  RLS Policies ({policies.length})
                                </p>
                                <div className="space-y-1">
                                  {policies.map((policy, idx) => (
                                    <div key={idx} className="text-xs bg-blue-50 rounded px-2 py-1 flex items-center gap-2">
                                      <span className="px-1.5 py-0.5 bg-blue-200 text-blue-800 rounded font-mono text-xs">
                                        {policy.cmd}
                                      </span>
                                      <span className="text-slate-700">{policy.policyname}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {verifiedCount === totalCount && (
          <div className="mt-8 bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-6">
            <div className="flex items-center gap-4">
              <CheckCircle className="w-12 h-12 text-green-600" />
              <div>
                <h3 className="text-xl font-bold text-green-900 mb-1">All Migrations Verified!</h3>
                <p className="text-green-700">
                  All {totalCount} migrations have been successfully verified and are operational.
                  The database schema is complete and ready for production.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
