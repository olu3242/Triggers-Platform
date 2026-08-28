import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Clock, Code2, CheckCircle } from 'lucide-react';

interface IdeSession {
  id: string;
  provider_key: string;
  workspace_url: string;
  session_status: string;
  launched_at: string;
  ended_at: string | null;
}

interface Props {
  projectId: string;
}

export function IdeSessionHistory({ projectId }: Props) {
  const [sessions, setSessions] = useState<IdeSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSessions();
  }, [projectId]);

  const fetchSessions = async () => {
    const { data } = await supabase
      .from('ide_sessions')
      .select('*')
      .eq('project_id', projectId)
      .order('launched_at', { ascending: false })
      .limit(10);

    setSessions(data || []);
    setLoading(false);
  };

  return (
    <div className="bg-slate-900 rounded-lg border border-slate-700 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-700">
        <h4 className="text-lg font-semibold text-white flex items-center gap-2">
          <Clock className="w-5 h-5 text-blue-400" />
          IDE Session History
        </h4>
      </div>

      {loading ? (
        <div className="px-6 py-8 text-center text-slate-400">Loading sessions...</div>
      ) : sessions.length === 0 ? (
        <div className="px-6 py-8 text-center text-slate-400">No IDE sessions yet</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-800">
              <tr>
                <th className="text-left px-6 py-3 text-sm font-semibold text-slate-300">IDE</th>
                <th className="text-left px-6 py-3 text-sm font-semibold text-slate-300">Status</th>
                <th className="text-left px-6 py-3 text-sm font-semibold text-slate-300">Launched</th>
                <th className="text-left px-6 py-3 text-sm font-semibold text-slate-300">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700">
              {sessions.map((session) => (
                <tr key={session.id} className="hover:bg-slate-800/50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Code2 className="w-4 h-4 text-blue-400" />
                      <span className="text-sm text-white">
                        {session.provider_key === 'vscode_web' ? 'VS Code Web' :
                         session.provider_key === 'github_codespaces' ? 'GitHub Codespaces' :
                         'JetBrains Gateway'}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      session.session_status === 'launched' ? 'bg-green-500/20 text-green-300' :
                      session.session_status === 'ended' ? 'bg-slate-600 text-slate-300' :
                      'bg-blue-500/20 text-blue-300'
                    }`}>
                      {session.session_status === 'launched' && <CheckCircle className="w-3 h-3 inline mr-1" />}
                      {session.session_status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-400">
                    {new Date(session.launched_at).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-400">
                    {session.ended_at
                      ? `${Math.round((new Date(session.ended_at).getTime() - new Date(session.launched_at).getTime()) / 60000)} min`
                      : 'Active'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
