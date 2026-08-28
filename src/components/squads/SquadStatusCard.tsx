import { Users, Target, Mail, CheckCircle, RotateCw, Send } from 'lucide-react';

interface SquadStatusCardProps {
  squadStatus: string;
  rolesRequired: number;
  rolesFilled: number;
  candidatesFound: number;
  invitesSent: number;
  onRefreshMatches: () => void;
  onSendInvites: () => void;
  loading?: boolean;
}

export default function SquadStatusCard({
  squadStatus,
  rolesRequired,
  rolesFilled,
  candidatesFound,
  invitesSent,
  onRefreshMatches,
  onSendInvites,
  loading = false,
}: SquadStatusCardProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'complete':
        return 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20';
      case 'forming':
      case 'inviting':
        return 'bg-blue-500/10 text-blue-300 border-blue-500/20';
      case 'matching':
        return 'bg-amber-500/10 text-amber-300 border-amber-500/20';
      default:
        return 'bg-slate-500/10 text-slate-300 border-slate-500/20';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'complete':
        return 'Squad Complete';
      case 'forming':
        return 'Squad Forming';
      case 'inviting':
        return 'Sending Invites';
      case 'matching':
        return 'Finding Matches';
      default:
        return 'Squad Open';
    }
  };

  const completionPercentage = rolesRequired > 0 ? (rolesFilled / rolesRequired) * 100 : 0;

  return (
    <div className="bg-slate-900/50 rounded-xl border border-slate-700/50 overflow-hidden">
      <div className="p-5 border-b border-slate-700/50">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">Squad Formation</h3>
          <div className={`px-3 py-1.5 rounded-lg border ${getStatusColor(squadStatus)}`}>
            <span className="text-sm font-medium">{getStatusLabel(squadStatus)}</span>
          </div>
        </div>
      </div>

      <div className="p-5 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-slate-800/50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Target className="w-4 h-4 text-blue-400" />
              <span className="text-sm text-slate-400">Roles Needed</span>
            </div>
            <div className="text-2xl font-bold text-white">{rolesRequired}</div>
          </div>

          <div className="bg-slate-800/50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              <span className="text-sm text-slate-400">Roles Filled</span>
            </div>
            <div className="text-2xl font-bold text-white">{rolesFilled}</div>
          </div>

          <div className="bg-slate-800/50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Users className="w-4 h-4 text-amber-400" />
              <span className="text-sm text-slate-400">Top Matches</span>
            </div>
            <div className="text-2xl font-bold text-white">{candidatesFound}</div>
          </div>

          <div className="bg-slate-800/50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Mail className="w-4 h-4 text-purple-400" />
              <span className="text-sm text-slate-400">Invites Sent</span>
            </div>
            <div className="text-2xl font-bold text-white">{invitesSent}</div>
          </div>
        </div>

        {rolesRequired > 0 && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-slate-400">Squad Progress</span>
              <span className="text-sm font-medium text-white">{Math.round(completionPercentage)}%</span>
            </div>
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 transition-all duration-500"
                style={{ width: `${completionPercentage}%` }}
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            onClick={onRefreshMatches}
            disabled={loading}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 disabled:bg-slate-800/50 text-white rounded-lg transition-colors"
          >
            <RotateCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span className="text-sm font-medium">Refresh Matches</span>
          </button>

          <button
            onClick={onSendInvites}
            disabled={loading || candidatesFound === 0}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 text-white rounded-lg transition-colors"
          >
            <Send className="w-4 h-4" />
            <span className="text-sm font-medium">Send Invites</span>
          </button>
        </div>

        {squadStatus === 'complete' && (
          <div className="mt-4 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
            <div className="flex items-center gap-2 text-emerald-300">
              <CheckCircle className="w-5 h-5" />
              <span className="text-sm font-medium">Squad formation complete! All core roles are filled.</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
