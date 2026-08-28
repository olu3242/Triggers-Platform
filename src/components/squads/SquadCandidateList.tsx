import { Award, Mail, User, TrendingUp } from 'lucide-react';

interface Candidate {
  id: string;
  user_id: string;
  match_score: number;
  match_reason: string;
  status: string;
  users?: {
    id: string;
    name: string;
    email: string;
    role: string;
    reputation: number;
  };
}

interface SquadCandidateListProps {
  candidates: Candidate[];
  onInvite?: (candidateId: string) => void;
}

export default function SquadCandidateList({ candidates, onInvite }: SquadCandidateListProps) {
  const getStatusBadge = (status: string) => {
    const styles: Record<string, { bg: string; text: string }> = {
      suggested: { bg: 'bg-blue-500/10', text: 'text-blue-300' },
      invited: { bg: 'bg-amber-500/10', text: 'text-amber-300' },
      accepted: { bg: 'bg-emerald-500/10', text: 'text-emerald-300' },
      declined: { bg: 'bg-slate-500/10', text: 'text-slate-400' },
      joined: { bg: 'bg-green-500/10', text: 'text-green-300' },
    };

    const style = styles[status] || styles.suggested;

    return (
      <span className={`px-2.5 py-1 rounded-full ${style.bg} ${style.text} text-xs font-medium capitalize`}>
        {status}
      </span>
    );
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-400';
    if (score >= 60) return 'text-blue-400';
    if (score >= 40) return 'text-amber-400';
    return 'text-slate-400';
  };

  if (candidates.length === 0) {
    return (
      <div className="bg-slate-900/50 rounded-xl border border-slate-700/50 p-8 text-center">
        <User className="w-12 h-12 text-slate-600 mx-auto mb-3" />
        <p className="text-slate-400">No candidate matches found</p>
        <p className="text-sm text-slate-500 mt-1">Generate matches to see recommended squad members</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-900/50 rounded-xl border border-slate-700/50 overflow-hidden">
      <div className="p-5 border-b border-slate-700/50">
        <h3 className="text-lg font-semibold text-white">Recommended Builders</h3>
        <p className="text-sm text-slate-400 mt-1">
          Top {candidates.length} candidates based on your squad criteria
        </p>
      </div>

      <div className="divide-y divide-slate-700/50">
        {candidates.map((candidate) => {
          const user = candidate.users;
          if (!user) return null;

          return (
            <div
              key={candidate.id}
              className="p-5 hover:bg-slate-800/30 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold">
                      {user.name?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <div>
                      <h4 className="text-white font-medium">{user.name || 'Unknown User'}</h4>
                      <p className="text-sm text-slate-400">{user.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 mb-3">
                    <div className="flex items-center gap-1.5 text-sm">
                      <User className="w-4 h-4 text-slate-400" />
                      <span className="text-slate-300">{user.role || 'Builder'}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-sm">
                      <Award className="w-4 h-4 text-amber-400" />
                      <span className="text-slate-300">{user.reputation || 0} reputation</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 mb-3">
                    <TrendingUp className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-slate-400">{candidate.match_reason}</p>
                  </div>

                  <div className="flex items-center gap-3">
                    {getStatusBadge(candidate.status)}
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-slate-500">Match Score:</span>
                      <span className={`text-sm font-bold ${getScoreColor(candidate.match_score)}`}>
                        {candidate.match_score}
                      </span>
                    </div>
                  </div>
                </div>

                {candidate.status === 'suggested' && onInvite && (
                  <button
                    onClick={() => onInvite(candidate.id)}
                    className="ml-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
                  >
                    <Mail className="w-4 h-4" />
                    Invite
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="p-4 bg-slate-800/30 border-t border-slate-700/50">
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-400">Showing {candidates.length} candidates</span>
          <div className="flex items-center gap-4 text-slate-400">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-blue-500"></div>
              <span>{candidates.filter((c) => c.status === 'suggested').length} suggested</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-amber-500"></div>
              <span>{candidates.filter((c) => c.status === 'invited').length} invited</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
              <span>{candidates.filter((c) => c.status === 'joined').length} joined</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
