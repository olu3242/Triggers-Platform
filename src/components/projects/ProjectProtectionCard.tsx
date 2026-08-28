import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Shield, Lock, AlertTriangle, X } from 'lucide-react';
import { IdeSessionHistory } from './IdeSessionHistory';
import { WriteAccessRequestCard } from './WriteAccessRequestCard';

interface ConnectedProject {
  id: string;
  repo_owner: string;
  repo_name: string;
  repo_full_name: string;
  default_branch: string;
  access_mode: string;
  write_enabled: boolean;
}

interface ProjectPolicy {
  portfolio_protection_mode: string;
  requires_approval_for_write: boolean;
  allow_branch_restrictions: boolean;
  allow_export: boolean;
  allow_download: boolean;
}

interface Props {
  project: ConnectedProject;
  onClose: () => void;
  onUpdated: () => void;
}

export function ProjectProtectionCard({ project, onClose, onUpdated }: Props) {
  const [policy, setPolicy] = useState<ProjectPolicy | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPolicy();
  }, [project.id]);

  const fetchPolicy = async () => {
    const { data } = await supabase
      .from('project_access_policies')
      .select('*')
      .eq('project_id', project.id)
      .maybeSingle();

    setPolicy(data);
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800 rounded-lg border border-slate-700 max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-slate-700 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-white">Project Settings</h3>
            <p className="text-sm text-slate-400 mt-1">
              {project.repo_full_name || `${project.repo_owner}/${project.repo_name}`}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="bg-slate-900 rounded-lg border border-slate-700 p-6">
            <div className="flex items-center gap-3 mb-4">
              <Shield className="w-5 h-5 text-green-400" />
              <h4 className="text-lg font-semibold text-white">Portfolio Protection</h4>
            </div>

            {loading ? (
              <p className="text-slate-400">Loading policy...</p>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-white">Protection Mode</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {policy?.portfolio_protection_mode === 'protected'
                        ? 'Read-only unless approved'
                        : policy?.portfolio_protection_mode === 'view_only'
                        ? 'View only, no commits'
                        : 'Contributor access'}
                    </p>
                  </div>
                  <span className={`px-3 py-1 rounded text-xs font-medium ${
                    policy?.portfolio_protection_mode === 'protected' ? 'bg-green-500/20 text-green-300' :
                    policy?.portfolio_protection_mode === 'view_only' ? 'bg-blue-500/20 text-blue-300' :
                    'bg-purple-500/20 text-purple-300'
                  }`}>
                    {policy?.portfolio_protection_mode || 'protected'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-2">
                    {policy?.requires_approval_for_write ? (
                      <Lock className="w-4 h-4 text-green-400" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-yellow-400" />
                    )}
                    <span className="text-sm text-slate-300">
                      {policy?.requires_approval_for_write ? 'Approval Required' : 'No Approval'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {policy?.allow_branch_restrictions ? (
                      <Lock className="w-4 h-4 text-green-400" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-yellow-400" />
                    )}
                    <span className="text-sm text-slate-300">
                      {policy?.allow_branch_restrictions ? 'Branch Restrictions' : 'All Branches'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {!policy?.allow_export ? (
                      <Lock className="w-4 h-4 text-green-400" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-yellow-400" />
                    )}
                    <span className="text-sm text-slate-300">
                      {!policy?.allow_export ? 'Export Disabled' : 'Export Enabled'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {!policy?.allow_download ? (
                      <Lock className="w-4 h-4 text-green-400" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-yellow-400" />
                    )}
                    <span className="text-sm text-slate-300">
                      {!policy?.allow_download ? 'Download Disabled' : 'Download Enabled'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <WriteAccessRequestCard project={project} onRequested={onUpdated} />

          <IdeSessionHistory projectId={project.id} />
        </div>

        <div className="px-6 py-4 border-t border-slate-700">
          <button
            onClick={onClose}
            className="w-full px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
