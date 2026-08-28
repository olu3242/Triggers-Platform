import { useState } from 'react';
import { CheckCircle, XCircle, Mail, Clock } from 'lucide-react';

interface SquadInviteResponseCardProps {
  invite: {
    id: string;
    role_name?: string;
    status: string;
    message?: string;
    created_at: string;
    responded_at?: string;
  };
  trigger?: {
    id: string;
    title?: string;
    description?: string;
  };
  userId: string;
  onDone?: () => void;
}

export default function SquadInviteResponseCard({
  invite,
  trigger,
  userId,
  onDone,
}: SquadInviteResponseCardProps) {
  const [loading, setLoading] = useState<'accepted' | 'declined' | null>(null);
  const [responseMessage, setResponseMessage] = useState('');
  const [error, setError] = useState<string | null>(null);

  const respond = async (response: 'accepted' | 'declined') => {
    try {
      setLoading(response);
      setError(null);

      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/respond-squad-invite`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({
            invite_id: invite.id,
            response,
            user_id: userId,
            message: responseMessage || null,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.error || 'Failed to respond to invite');
      }

      onDone?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invite response failed');
    } finally {
      setLoading(null);
    }
  };

  const getStatusBadge = () => {
    switch (invite.status) {
      case 'accepted':
        return (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span className="text-sm font-medium text-emerald-300">Accepted</span>
          </div>
        );
      case 'declined':
        return (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-rose-500/10 border border-rose-500/20 rounded-lg">
            <XCircle className="w-4 h-4 text-rose-400" />
            <span className="text-sm font-medium text-rose-300">Declined</span>
          </div>
        );
      case 'pending':
        return (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-lg">
            <Clock className="w-4 h-4 text-amber-400" />
            <span className="text-sm font-medium text-amber-300">Pending</span>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="bg-slate-900/50 rounded-xl border border-slate-700/50 overflow-hidden">
      <div className="p-5 border-b border-slate-700/50">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <Mail className="w-4 h-4 text-blue-400" />
              <span className="text-sm text-slate-400">Squad Invite</span>
            </div>
            <h3 className="text-xl font-semibold text-white">
              {trigger?.title || 'Trigger Invite'}
            </h3>
            {trigger?.description && (
              <p className="mt-2 text-sm text-slate-400 line-clamp-2">{trigger.description}</p>
            )}
          </div>
          {getStatusBadge()}
        </div>
      </div>

      <div className="p-5 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-slate-800/50 rounded-lg p-3">
            <div className="text-sm text-slate-400 mb-1">Your Role</div>
            <div className="text-white font-medium">{invite.role_name || 'Builder'}</div>
          </div>
          <div className="bg-slate-800/50 rounded-lg p-3">
            <div className="text-sm text-slate-400 mb-1">Invited</div>
            <div className="text-white font-medium">
              {new Date(invite.created_at).toLocaleDateString()}
            </div>
          </div>
        </div>

        {invite.message && (
          <div className="p-3 bg-slate-800/50 rounded-lg border border-slate-700/50">
            <p className="text-sm text-slate-300">{invite.message}</p>
          </div>
        )}

        {invite.status === 'pending' && (
          <>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Optional Message
              </label>
              <textarea
                value={responseMessage}
                onChange={(e) => setResponseMessage(e.target.value)}
                placeholder="Add a message (optional)"
                className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                rows={3}
              />
            </div>

            {error && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg">
                <p className="text-sm text-rose-300">{error}</p>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => respond('accepted')}
                disabled={loading !== null}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-600/50 text-white rounded-lg transition-colors"
              >
                <CheckCircle className="w-4 h-4" />
                <span className="font-medium">
                  {loading === 'accepted' ? 'Accepting...' : 'Accept Invite'}
                </span>
              </button>

              <button
                onClick={() => respond('declined')}
                disabled={loading !== null}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 disabled:bg-slate-800/50 text-white rounded-lg transition-colors border border-slate-700"
              >
                <XCircle className="w-4 h-4" />
                <span className="font-medium">
                  {loading === 'declined' ? 'Declining...' : 'Decline Invite'}
                </span>
              </button>
            </div>
          </>
        )}

        {invite.status !== 'pending' && invite.responded_at && (
          <div className="p-3 bg-slate-800/50 rounded-lg">
            <p className="text-sm text-slate-400">
              Responded on {new Date(invite.responded_at).toLocaleString()}
            </p>
          </div>
        )}

        {trigger && (
          <a
            href={`/triggers/${trigger.id}`}
            className="block text-center px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors"
          >
            View Trigger Details
          </a>
        )}
      </div>
    </div>
  );
}
