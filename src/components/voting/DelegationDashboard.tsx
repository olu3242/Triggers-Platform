import { useState } from 'react';
import { Users, UserPlus, X, TrendingUp } from 'lucide-react';
import { useVoteDelegation } from '../../hooks/useVoteDelegation';

export function DelegationDashboard() {
  const {
    myDelegations,
    delegationsToMe,
    totalDelegatedPower,
    loading,
    revokeDelegation
  } = useVoteDelegation();

  const [showAddDelegation, setShowAddDelegation] = useState(false);

  const handleRevoke = async (delegationId: string) => {
    if (confirm('Are you sure you want to revoke this delegation?')) {
      await revokeDelegation(delegationId);
    }
  };

  if (loading) {
    return <div className="text-center py-8 text-slate-400">Loading delegations...</div>;
  }

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
          <Users className="w-5 h-5" />
          Delegated Voting
        </h3>
        <button
          onClick={() => setShowAddDelegation(!showAddDelegation)}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium
                   rounded-lg transition-colors flex items-center gap-2"
        >
          <UserPlus className="w-4 h-4" />
          Add Delegation
        </button>
      </div>

      <div className="mb-6 p-4 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 rounded-lg
                    border border-indigo-500/20">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm text-slate-400 mb-1">Total Delegated Influence</div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-400" />
              <span className="text-2xl font-bold text-white">
                +{totalDelegatedPower}
              </span>
            </div>
          </div>
          <div className="text-sm text-slate-400">
            {delegationsToMe.length} {delegationsToMe.length === 1 ? 'person' : 'people'}
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <div>
          <h4 className="text-sm font-medium text-slate-300 mb-3">You Delegated To</h4>
          {myDelegations.length === 0 ? (
            <div className="text-center py-6 text-slate-500 text-sm">
              You haven't delegated voting power to anyone yet
            </div>
          ) : (
            <div className="space-y-2">
              {myDelegations.map((delegation) => (
                <div
                  key={delegation.id}
                  className="flex items-center justify-between p-3 bg-slate-900 rounded-lg
                           border border-slate-700"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-indigo-500 rounded-full flex items-center justify-center">
                      <span className="text-sm font-bold text-white">
                        {delegation.delegate?.full_name?.[0] || '?'}
                      </span>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-slate-200">
                        {delegation.delegate?.full_name || 'Unknown User'}
                      </div>
                      {delegation.category && (
                        <div className="text-xs text-slate-400">
                          Category: {delegation.category}
                        </div>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => handleRevoke(delegation.id)}
                    className="p-1 hover:bg-slate-700 rounded transition-colors"
                  >
                    <X className="w-4 h-4 text-slate-400 hover:text-red-400" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <h4 className="text-sm font-medium text-slate-300 mb-3">Delegated to You</h4>
          {delegationsToMe.length === 0 ? (
            <div className="text-center py-6 text-slate-500 text-sm">
              No one has delegated voting power to you yet
            </div>
          ) : (
            <div className="space-y-2">
              {delegationsToMe.map((delegation) => (
                <div
                  key={delegation.id}
                  className="flex items-center justify-between p-3 bg-slate-900 rounded-lg
                           border border-slate-700"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                      <span className="text-sm font-bold text-white">
                        {delegation.delegator?.full_name?.[0] || '?'}
                      </span>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-slate-200">
                        {delegation.delegator?.full_name || 'Unknown User'}
                      </div>
                      {delegation.category && (
                        <div className="text-xs text-slate-400">
                          Category: {delegation.category}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-sm text-green-400 font-medium">+1</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showAddDelegation && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-800 rounded-xl p-6 max-w-md w-full">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-100">Add Delegation</h3>
              <button
                onClick={() => setShowAddDelegation(false)}
                className="p-1 hover:bg-slate-700 rounded transition-colors"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <p className="text-sm text-slate-400 mb-4">
              Delegate your voting power to a trusted expert in a specific category.
            </p>
            <div className="text-center py-4 text-slate-500">
              Feature coming soon...
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
