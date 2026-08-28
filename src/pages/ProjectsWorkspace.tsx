import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { ConnectCodeProviderCard } from '../components/projects/ConnectCodeProviderCard';
import { ProjectPickerTable } from '../components/projects/ProjectPickerTable';
import { Code2, Shield, Lock } from 'lucide-react';

interface ConnectedAccount {
  id: string;
  provider_key: string;
  external_username: string;
  status: string;
}

interface ConnectedProject {
  id: string;
  repo_owner: string;
  repo_name: string;
  repo_full_name: string;
  default_branch: string;
  access_mode: string;
  visibility: string;
  write_enabled: boolean;
  created_at: string;
}

export function ProjectsWorkspace() {
  const [account, setAccount] = useState<ConnectedAccount | null>(null);
  const [projects, setProjects] = useState<ConnectedProject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const [accountRes, projectsRes] = await Promise.all([
      supabase.from('connected_code_accounts').select('*').eq('provider_key', 'github').maybeSingle(),
      supabase.from('connected_projects').select('*').order('created_at', { ascending: false }),
    ]);

    setAccount(accountRes.data);
    setProjects(projectsRes.data || []);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-slate-400">Loading projects...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 py-8 px-4">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <Code2 className="w-8 h-8 text-blue-400" />
              Projects & IDE Access
            </h1>
            <p className="text-slate-400 mt-2">
              Connect your code repositories and launch secure IDE sessions
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
            <div className="flex items-center gap-3 mb-4">
              <Shield className="w-5 h-5 text-green-400" />
              <h3 className="text-lg font-semibold text-white">Protected Portfolio</h3>
            </div>
            <p className="text-sm text-slate-400">
              All projects default to read-only mode with portfolio protection enabled
            </p>
          </div>

          <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
            <div className="flex items-center gap-3 mb-4">
              <Lock className="w-5 h-5 text-blue-400" />
              <h3 className="text-lg font-semibold text-white">Explicit Access</h3>
            </div>
            <p className="text-sm text-slate-400">
              Only repositories you explicitly grant are visible and accessible
            </p>
          </div>

          <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
            <div className="flex items-center gap-3 mb-4">
              <Code2 className="w-5 h-5 text-purple-400" />
              <h3 className="text-lg font-semibold text-white">Browser IDE</h3>
            </div>
            <p className="text-sm text-slate-400">
              Launch VS Code Web directly from TRIGGERS with one click
            </p>
          </div>
        </div>

        <ConnectCodeProviderCard account={account} onConnected={fetchData} />

        {account && (
          <ProjectPickerTable projects={projects} onProjectAdded={fetchData} />
        )}
      </div>
    </div>
  );
}
