import { useState } from 'react';
import { useFunding } from '../../hooks/useFunding';
import { DollarSign, TrendingUp, Target, Calendar, Award, X } from 'lucide-react';
import { LoadingSpinner } from '../shared/LoadingSpinner';
import { format } from 'date-fns';

export function FundingMarketplace() {
  const { fundingIdeas, myInvestments, loading, createInvestment, calculateProgress } = useFunding();
  const [selectedIdea, setSelectedIdea] = useState<string | null>(null);
  const [investmentAmount, setInvestmentAmount] = useState('');
  const [showInvestModal, setShowInvestModal] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  const selectedIdeaData = fundingIdeas.find(idea => idea.id === selectedIdea);

  async function handleInvest() {
    if (!selectedIdea || !investmentAmount) return;

    const amount = parseFloat(investmentAmount);
    if (isNaN(amount) || amount <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    setProcessing(true);
    setError('');

    try {
      await createInvestment(selectedIdea, amount);
      setShowInvestModal(false);
      setSelectedIdea(null);
      setInvestmentAmount('');
    } catch (err: any) {
      setError(err.message || 'Failed to process investment');
    } finally {
      setProcessing(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-barlow-condensed font-bold text-bone uppercase tracking-wider">
          Funding Marketplace
        </h1>
        <p className="text-dim mt-2 font-barlow">
          Support innovative triggers and help turn ideas into reality
        </p>
      </div>

      {myInvestments.length > 0 && (
        <div className="bg-steel p-6 border border-graphite">
          <div className="flex items-center space-x-2 mb-4">
            <TrendingUp className="h-5 w-5 text-fire" />
            <h2 className="text-xl font-barlow-condensed font-bold text-bone uppercase">
              My Investments
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-charcoal p-4">
              <p className="text-xs text-dim font-barlow-condensed uppercase tracking-wider mb-1">
                Total Invested
              </p>
              <p className="text-2xl font-barlow-condensed font-bold text-bone">
                ${myInvestments.reduce((sum, inv) => sum + inv.amount, 0).toFixed(0)}
              </p>
            </div>
            <div className="bg-charcoal p-4">
              <p className="text-xs text-dim font-barlow-condensed uppercase tracking-wider mb-1">
                Active Investments
              </p>
              <p className="text-2xl font-barlow-condensed font-bold text-bone">
                {myInvestments.filter(inv => inv.status === 'completed').length}
              </p>
            </div>
            <div className="bg-charcoal p-4">
              <p className="text-xs text-dim font-barlow-condensed uppercase tracking-wider mb-1">
                Triggers Supported
              </p>
              <p className="text-2xl font-barlow-condensed font-bold text-bone">
                {new Set(myInvestments.map(inv => inv.idea_id)).size}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {fundingIdeas.map((idea) => {
          const progress = calculateProgress(idea.funding_raised, idea.funding_goal);
          const daysLeft = idea.funding_deadline
            ? Math.max(0, Math.ceil((new Date(idea.funding_deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
            : null;

          return (
            <div
              key={idea.id}
              className="bg-steel border border-graphite p-6 hover:border-fire transition-colors"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="font-barlow-condensed font-bold text-bone text-lg mb-2">
                    {idea.title}
                  </h3>
                  <p className="text-sm text-mist font-barlow line-clamp-2">
                    {idea.description}
                  </p>
                </div>
              </div>

              {idea.impact_score && (
                <div className="flex items-center space-x-2 mb-4">
                  <Award className="h-4 w-4 text-fire" />
                  <span className="text-sm font-barlow text-dim">
                    Impact Score: <span className="text-fire font-bold">{idea.impact_score}</span>
                  </span>
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-dim font-barlow-condensed uppercase tracking-wider">
                      Funding Progress
                    </span>
                    <span className="text-xs text-bone font-mono">
                      {progress.toFixed(0)}%
                    </span>
                  </div>
                  <div className="w-full bg-charcoal h-2">
                    <div
                      className="bg-fire h-2 transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-sm text-mist font-mono">
                      ${idea.funding_raised.toFixed(0)}
                    </span>
                    <span className="text-sm text-dim font-mono">
                      ${idea.funding_goal.toFixed(0)}
                    </span>
                  </div>
                </div>

                {daysLeft !== null && (
                  <div className="flex items-center space-x-2 text-sm text-dim">
                    <Calendar className="h-4 w-4" />
                    <span className="font-barlow">
                      {daysLeft > 0 ? `${daysLeft} days left` : 'Deadline passed'}
                    </span>
                  </div>
                )}

                <button
                  onClick={() => {
                    setSelectedIdea(idea.id);
                    setShowInvestModal(true);
                  }}
                  className="w-full bg-fire text-ink py-2 px-4 font-barlow-condensed font-bold uppercase tracking-wider hover:bg-ember transition-colors"
                >
                  Fund This Trigger
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {fundingIdeas.length === 0 && (
        <div className="bg-steel border border-graphite p-12 text-center">
          <Target className="h-16 w-16 mx-auto mb-4 text-dim opacity-50" />
          <p className="text-mist font-barlow mb-2">No funding opportunities available</p>
          <p className="text-sm text-dim">
            Check back soon for new triggers seeking funding
          </p>
        </div>
      )}

      {showInvestModal && selectedIdeaData && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-charcoal border border-steel max-w-md w-full p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-barlow-condensed font-bold text-bone uppercase tracking-wide">
                Fund Trigger
              </h2>
              <button
                onClick={() => {
                  setShowInvestModal(false);
                  setSelectedIdea(null);
                  setError('');
                }}
                className="text-mist hover:text-bone transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="mb-6">
              <h3 className="font-barlow-condensed font-bold text-bone mb-2">
                {selectedIdeaData.title}
              </h3>
              <div className="flex items-center justify-between text-sm">
                <span className="text-dim font-barlow">
                  Goal: ${selectedIdeaData.funding_goal.toFixed(0)}
                </span>
                <span className="text-fire font-barlow">
                  Raised: ${selectedIdeaData.funding_raised.toFixed(0)}
                </span>
              </div>
            </div>

            {error && (
              <div className="bg-fire bg-opacity-10 border border-fire text-ember px-4 py-3 mb-4">
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-barlow-condensed font-medium text-dim mb-2 uppercase tracking-wider">
                  Investment Amount (USD)
                </label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-3 h-5 w-5 text-mist" />
                  <input
                    type="number"
                    value={investmentAmount}
                    onChange={(e) => setInvestmentAmount(e.target.value)}
                    placeholder="0.00"
                    min="1"
                    step="1"
                    className="w-full pl-10 pr-4 py-3 bg-steel border border-graphite text-bone placeholder-ash focus:border-fire focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => {
                    setShowInvestModal(false);
                    setSelectedIdea(null);
                    setError('');
                  }}
                  className="flex-1 px-4 py-3 border border-steel text-mist hover:bg-steel transition-colors font-barlow"
                >
                  Cancel
                </button>
                <button
                  onClick={handleInvest}
                  disabled={processing || !investmentAmount}
                  className="flex-1 px-4 py-3 bg-fire text-ink hover:bg-ember disabled:opacity-50 disabled:cursor-not-allowed transition-all font-barlow-condensed font-bold uppercase tracking-wider"
                >
                  {processing ? 'Processing...' : 'Invest Now'}
                </button>
              </div>
            </div>

            <p className="text-xs text-dim mt-4 font-barlow text-center">
              Note: This is a demo. No real payment will be processed.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
