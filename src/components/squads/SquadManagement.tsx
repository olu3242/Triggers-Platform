import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useSquadCriteria } from '../../hooks/useSquadCriteria';
import SquadStatusCard from './SquadStatusCard';
import SquadCriteriaForm from './SquadCriteriaForm';
import SquadCandidateList from './SquadCandidateList';
import { LoadingSpinner } from '../shared/LoadingSpinner';
import { AlertCircle } from 'lucide-react';
import { GrowthInvitationPanel } from './GrowthInvitationPanel';

interface SquadManagementProps {
  triggerId: string;
}

export default function SquadManagement({ triggerId }: SquadManagementProps) {
  const { user } = useAuth();
  const {
    criteria,
    roles,
    skills,
    languages,
    candidates,
    loading,
    error,
    saveCriteria,
    addRole,
    removeRole,
    addSkill,
    removeSkill,
    addLanguage,
    removeLanguage,
    refreshMatches,
    sendInvites,
  } = useSquadCriteria(triggerId);

  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleRefreshMatches = async () => {
    if (!user) return;

    setActionLoading(true);
    setActionError(null);

    try {
      await refreshMatches(user.id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to refresh matches');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSendInvites = async () => {
    if (!user) return;

    setActionLoading(true);
    setActionError(null);

    try {
      await sendInvites(user.id, 5);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to send invites');
    } finally {
      setActionLoading(false);
    }
  };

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
        <div className="flex items-center gap-3 text-rose-300">
          <AlertCircle className="w-5 h-5" />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  const invitesSent = candidates.filter((c) => c.status === 'invited' || c.status === 'joined').length;
  const squadStatus = criteria ? 'matching' : 'open';

  return (
    <div className="space-y-6">
      <GrowthInvitationPanel triggerId={triggerId} />
      {actionError && (
        <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4">
          <div className="flex items-center gap-3 text-rose-300">
            <AlertCircle className="w-5 h-5" />
            <span>{actionError}</span>
          </div>
        </div>
      )}

      <SquadStatusCard
        squadStatus={squadStatus}
        rolesRequired={roles.filter((r) => r.required).length}
        rolesFilled={0}
        candidatesFound={candidates.length}
        invitesSent={invitesSent}
        onRefreshMatches={handleRefreshMatches}
        onSendInvites={handleSendInvites}
        loading={actionLoading}
      />

      <SquadCriteriaForm
        criteria={criteria}
        roles={roles}
        skills={skills}
        languages={languages}
        onSaveCriteria={saveCriteria}
        onAddRole={addRole}
        onRemoveRole={removeRole}
        onAddSkill={addSkill}
        onRemoveSkill={removeSkill}
        onAddLanguage={addLanguage}
        onRemoveLanguage={removeLanguage}
      />

      {candidates.length > 0 && <SquadCandidateList candidates={candidates} />}
    </div>
  );
}
