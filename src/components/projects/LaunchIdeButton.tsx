import { useState } from 'react';
import { ExternalLink, Code2 } from 'lucide-react';

interface ConnectedProject {
  id: string;
  repo_owner: string;
  repo_name: string;
  repo_full_name: string;
  default_branch: string;
  access_mode: string;
  write_enabled: boolean;
}

interface Props {
  project: ConnectedProject;
}

export function LaunchIdeButton({ project }: Props) {
  const [launching, setLaunching] = useState(false);

  const handleLaunch = async () => {
    setLaunching(true);

    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/launch-ide-session`;

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          project_id: project.id,
          provider_key: 'vscode_web',
        }),
      });

      const result = await response.json();

      if (result.ok && result.workspace_url) {
        window.open(result.workspace_url, '_blank');
      } else {
        alert(`Error: ${result.error}`);
      }
    } catch (error) {
      alert('Failed to launch IDE');
    }

    setLaunching(false);
  };

  return (
    <button
      onClick={handleLaunch}
      disabled={launching}
      className="px-3 py-1.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center gap-2 text-sm disabled:opacity-50"
    >
      <Code2 className="w-4 h-4" />
      {launching ? 'Launching...' : 'Open in VS Code'}
      <ExternalLink className="w-3 h-3" />
    </button>
  );
}
