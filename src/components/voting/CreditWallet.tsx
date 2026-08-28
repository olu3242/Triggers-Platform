import { X, TrendingUp, TrendingDown } from 'lucide-react';
import { useVoteCredits } from '../../hooks/useVoteCredits';

interface CreditWalletProps {
  onClose?: () => void;
}

export function CreditWallet({ onClose }: CreditWalletProps) {
  const { credits, transactions, loading } = useVoteCredits();

  if (loading) {
    return <div className="text-center py-8 text-slate-400">Loading wallet...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-100">Vote Credit Wallet</h2>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 hover:bg-slate-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-slate-400" />
          </button>
        )}
      </div>

      <div className="p-6 bg-gradient-to-br from-indigo-500/20 to-purple-500/20 rounded-xl border border-indigo-500/30">
        <div className="text-sm text-indigo-300 mb-2">Current Balance</div>
        <div className="text-4xl font-bold text-white mb-4">
          {credits?.balance || 0}
          <span className="text-xl text-slate-400 ml-2">credits</span>
        </div>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-slate-400">Total Earned</div>
            <div className="text-green-400 font-medium">
              {credits?.total_earned || 0}
            </div>
          </div>
          <div>
            <div className="text-slate-400">Total Spent</div>
            <div className="text-red-400 font-medium">
              {credits?.total_spent || 0}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-700 bg-slate-900 p-4">
        <h3 className="text-sm font-medium text-slate-300 mb-1">Credit purchases</h3>
        <p className="text-sm text-slate-500">
          Purchases are unavailable until a verified payment flow is connected. Voting can only spend credits issued by the platform.
        </p>
      </div>

      <div>
        <h3 className="text-sm font-medium text-slate-300 mb-3">Recent Activity</h3>
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {transactions.length === 0 ? (
            <div className="text-center py-4 text-slate-500 text-sm">
              No transactions yet
            </div>
          ) : (
            transactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between p-3 bg-slate-900 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  {tx.amount > 0 ? (
                    <TrendingUp className="w-4 h-4 text-green-400" />
                  ) : (
                    <TrendingDown className="w-4 h-4 text-red-400" />
                  )}
                  <div>
                    <div className="text-sm text-slate-300">
                      {tx.description}
                    </div>
                    <div className="text-xs text-slate-500">
                      {new Date(tx.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <div className={`text-sm font-medium ${
                  tx.amount > 0 ? 'text-green-400' : 'text-red-400'
                }`}>
                  {tx.amount > 0 ? '+' : ''}{tx.amount}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
