import { Mail, Inbox } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useInviteManagement } from '../../hooks/useInviteManagement';
import SquadInviteResponseCard from './SquadInviteResponseCard';
import { LoadingSpinner } from '../shared/LoadingSpinner';

export default function MyInvitesView() {
  const { user } = useAuth();
  const { invites, loading, error, refresh } = useInviteManagement(user?.id || null);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-6">
        <p className="text-rose-300">{error}</p>
      </div>
    );
  }

  const pendingInvites = invites.filter((inv) => inv.status === 'pending');
  const respondedInvites = invites.filter((inv) => inv.status !== 'pending');

  return (
    <div className="space-y-6">
      <div className="bg-slate-900/50 rounded-xl border border-slate-700/50 p-6">
        <div className="flex items-center gap-3">
          <Mail className="w-8 h-8 text-blue-400" />
          <div>
            <h1 className="text-2xl font-bold text-white">My Squad Invites</h1>
            <p className="text-slate-400 mt-1">
              Manage your squad invitations and join innovative triggers
            </p>
          </div>
        </div>
      </div>

      {invites.length === 0 ? (
        <div className="bg-slate-900/50 rounded-xl border border-slate-700/50 p-12 text-center">
          <Inbox className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-white mb-2">No Invites Yet</h3>
          <p className="text-slate-400">
            You'll see squad invitations here when trigger owners invite you to join their teams.
          </p>
        </div>
      ) : (
        <>
          {pendingInvites.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-white">
                  Pending Invites
                </h2>
                <span className="px-2 py-0.5 bg-amber-500/10 text-amber-300 rounded-full text-xs font-medium">
                  {pendingInvites.length}
                </span>
              </div>

              <div className="grid gap-4">
                {pendingInvites.map((invite) => (
                  <SquadInviteResponseCard
                    key={invite.id}
                    invite={invite}
                    trigger={invite.innovation_triggers}
                    userId={user?.id || ''}
                    onDone={refresh}
                  />
                ))}
              </div>
            </div>
          )}

          {respondedInvites.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-white">
                Previous Invites
              </h2>

              <div className="grid gap-4">
                {respondedInvites.map((invite) => (
                  <SquadInviteResponseCard
                    key={invite.id}
                    invite={invite}
                    trigger={invite.innovation_triggers}
                    userId={user?.id || ''}
                    onDone={refresh}
                  />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
