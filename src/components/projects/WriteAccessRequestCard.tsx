import { useState } from 'react';
import { Lock, AlertCircle } from 'lucide-react';

interface ConnectedProject {
  id: string;
  repo_owner: string;
  repo_name: string;
  repo_full_name: string;
  write_enabled: boolean;
}

interface Props {
  project: ConnectedProject;
  onRequested: () => void;
}

export function WriteAccessRequestCard({ project, onRequested }: Props) {
  const [requesting, setRequesting] = useState(false);
  const [justification, setJustification] = useState('');

  const handleRequest = async () => {
    if (!justification.trim()) {
      alert('Please provide a justification for write access');
      return;
    }

    setRequesting(true);

    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/request-write-session`;

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          project_id: project.id,
          justification,
        }),
      });

      const result = await response.json();

      if (result.ok) {
        if (result.auto_approved) {
          alert('Write access enabled!');
        } else {
          alert('Write access request submitted for approval');
        }
        setJustification('');
        onRequested();
      } else {
        alert(`Error: ${result.error}`);
      }
    } catch (error) {
      alert('Failed to request write access');
    }

    setRequesting(false);
  };

  if (project.write_enabled) {
    return (
      <div className="bg-green-500/10 rounded-lg border border-green-500/30 p-6">
        <div className="flex items-center gap-3">
          <Lock className="w-5 h-5 text-green-400" />
          <div>
            <h4 className="text-lg font-semibold text-green-400">Write Access Enabled</h4>
            <p className="text-sm text-green-300 mt-1">
              You can commit and push changes to this repository
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 rounded-lg border border-slate-700 p-6">
      <div className="flex items-center gap-3 mb-4">
        <AlertCircle className="w-5 h-5 text-yellow-400" />
        <h4 className="text-lg font-semibold text-white">Request Write Access</h4>
      </div>

      <p className="text-sm text-slate-400 mb-4">
        This project is in read-only mode. Request write access to commit and push changes.
      </p>

      <div className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Justification
          </label>
          <textarea
            value={justification}
            onChange={(e) => setJustification(e.target.value)}
            placeholder="Explain why you need write access..."
            rows={3}
            className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <button
          onClick={handleRequest}
          disabled={requesting || !justification.trim()}
          className="w-full px-4 py-2 bg-yellow-500 text-slate-900 font-medium rounded-lg hover:bg-yellow-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {requesting ? 'Requesting...' : 'Request Write Access'}
        </button>
      </div>
    </div>
  );
}
