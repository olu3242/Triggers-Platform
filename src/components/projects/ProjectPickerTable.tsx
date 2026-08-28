import { useState } from 'react';
import { Plus, Folder, Lock, Globe, ExternalLink } from 'lucide-react';
import { LaunchIdeButton } from './LaunchIdeButton';
import { ProjectProtectionCard } from './ProjectProtectionCard';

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

interface Props {
  projects: ConnectedProject[];
  onProjectAdded: () => void;
}

export function ProjectPickerTable({ projects, onProjectAdded }: Props) {
  const [showPicker, setShowPicker] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ConnectedProject | null>(null);
  const [availableRepos, setAvailableRepos] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchRepos = async () => {
    setLoading(true);
    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/list-granted-projects`;

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();

      if (result.ok) {
        setAvailableRepos(result.repos || []);
        setShowPicker(true);
      } else {
        alert(`Error: ${result.error}`);
      }
    } catch (error) {
      alert('Failed to fetch repositories');
    }

    setLoading(false);
  };

  const handleAddProject = async (repo: any) => {
    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/save-connected-project`;

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          repo_owner: repo.owner,
          repo_name: repo.name,
          repo_full_name: repo.full_name,
          default_branch: repo.default_branch,
          visibility: repo.private ? 'private' : 'public',
        }),
      });

      const result = await response.json();

      if (result.ok) {
        setShowPicker(false);
        onProjectAdded();
      } else {
        alert(`Error: ${result.error}`);
      }
    } catch (error) {
      alert('Failed to add project');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-700 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">Your Projects</h3>
          <button
            onClick={fetchRepos}
            disabled={loading}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            Add Project
          </button>
        </div>

        {projects.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <Folder className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400">No projects added yet</p>
            <p className="text-sm text-slate-500 mt-2">
              Click "Add Project" to connect a repository
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-700/50">
                <tr>
                  <th className="text-left px-6 py-3 text-sm font-semibold text-slate-300">Repository</th>
                  <th className="text-left px-6 py-3 text-sm font-semibold text-slate-300">Branch</th>
                  <th className="text-left px-6 py-3 text-sm font-semibold text-slate-300">Access Mode</th>
                  <th className="text-left px-6 py-3 text-sm font-semibold text-slate-300">Visibility</th>
                  <th className="text-left px-6 py-3 text-sm font-semibold text-slate-300">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {projects.map((project) => (
                  <tr key={project.id} className="hover:bg-slate-700/30">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Folder className="w-4 h-4 text-blue-400" />
                        <span className="text-white font-medium">
                          {project.repo_full_name || `${project.repo_owner}/${project.repo_name}`}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-400">{project.default_branch}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        project.access_mode === 'read_only' ? 'bg-blue-500/20 text-blue-300' :
                        project.access_mode === 'contributor' ? 'bg-green-500/20 text-green-300' :
                        'bg-purple-500/20 text-purple-300'
                      }`}>
                        {project.access_mode === 'read_only' ? 'View Only' :
                         project.access_mode === 'contributor' ? 'Contributor' :
                         'Protected Portfolio'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 text-sm text-slate-400">
                        {project.visibility === 'private' ? (
                          <>
                            <Lock className="w-3 h-3" />
                            <span>Private</span>
                          </>
                        ) : (
                          <>
                            <Globe className="w-3 h-3" />
                            <span>Public</span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <LaunchIdeButton project={project} />
                        <button
                          onClick={() => setSelectedProject(project)}
                          className="px-3 py-1 text-sm text-slate-400 hover:text-white transition-colors"
                        >
                          Settings
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showPicker && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-lg border border-slate-700 max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-700">
              <h3 className="text-lg font-semibold text-white">Select Repository</h3>
              <p className="text-sm text-slate-400 mt-1">Choose a repository to add to your projects</p>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-2">
                {availableRepos.map((repo) => (
                  <div
                    key={repo.id}
                    className="bg-slate-900 rounded-lg border border-slate-700 p-4 hover:border-blue-500 transition-colors cursor-pointer"
                    onClick={() => handleAddProject(repo)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Folder className="w-5 h-5 text-blue-400" />
                        <div>
                          <p className="text-white font-medium">{repo.full_name}</p>
                          {repo.description && (
                            <p className="text-sm text-slate-400 mt-1">{repo.description}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {repo.private ? (
                          <Lock className="w-4 h-4 text-slate-400" />
                        ) : (
                          <Globe className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-700">
              <button
                onClick={() => setShowPicker(false)}
                className="w-full px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedProject && (
        <ProjectProtectionCard
          project={selectedProject}
          onClose={() => setSelectedProject(null)}
          onUpdated={onProjectAdded}
        />
      )}
    </div>
  );
}
