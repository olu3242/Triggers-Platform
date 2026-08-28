import { useState } from 'react';
import { Github, Check } from 'lucide-react';

interface ConnectedAccount {
  id: string;
  provider_key: string;
  external_username: string;
  status: string;
}

interface Props {
  account: ConnectedAccount | null;
  onConnected: () => void;
}

export function ConnectCodeProviderCard({ account, onConnected }: Props) {
  const [connecting, setConnecting] = useState(false);
  const [username, setUsername] = useState('');

  const handleConnect = async () => {
    if (!username.trim()) {
      alert('Please enter your GitHub username');
      return;
    }

    setConnecting(true);

    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/connect-github-app`;

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          external_account_id: username,
          external_username: username,
          auth_reference: 'mock_auth_ref',
        }),
      });

      const result = await response.json();

      if (result.ok) {
        onConnected();
      } else {
        alert(`Error: ${result.error}`);
      }
    } catch (error) {
      alert('Failed to connect GitHub account');
    }

    setConnecting(false);
  };

  if (account) {
    return (
      <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-slate-700 rounded-lg flex items-center justify-center">
              <Github className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">GitHub Connected</h3>
              <p className="text-sm text-slate-400">@{account.external_username}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 px-3 py-1 bg-green-500/20 rounded-lg">
            <Check className="w-4 h-4 text-green-400" />
            <span className="text-sm font-medium text-green-400">Connected</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-slate-700 rounded-lg flex items-center justify-center">
            <Github className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Connect GitHub</h3>
            <p className="text-sm text-slate-400">
              Connect your GitHub account to access your repositories
            </p>
          </div>
        </div>

        <div className="bg-slate-900 rounded-lg border border-slate-600 p-4 space-y-3">
          <p className="text-xs text-slate-400">
            In production, this would use GitHub App OAuth flow with fine-grained permissions.
            For demo purposes, enter your GitHub username:
          </p>
          <input
            type="text"
            placeholder="GitHub username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleConnect}
            disabled={connecting || !username.trim()}
            className="w-full px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {connecting ? 'Connecting...' : 'Connect GitHub'}
          </button>
        </div>
      </div>
    </div>
  );
}
