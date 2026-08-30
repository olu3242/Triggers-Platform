import { useState } from 'react';
import { X, TrendingUp, Calendar, User, Lightbulb } from 'lucide-react';
import { Database } from '../../lib/supabase';
import { TriggerMomentum } from '../shared/TriggerMomentum';
import { VoteButtons } from '../shared/VoteButtons';
import { MomentumBadge } from '../shared/MomentumBadge';
import { MomentumMilestone } from '../shared/MomentumMilestone';
import CelebrationBanner from '../shared/CelebrationBanner';
import MomentumRecoveryBanner from '../shared/MomentumRecoveryBanner';
import { TryAgainInsightsPanel } from '../shared/TryAgainInsightsPanel';
import { RefinementModal } from './RefinementModal';
import { useVoteMomentum } from '../../hooks/useVoteMomentum';
import { useIdeaRefinement } from '../../hooks/useIdeaRefinement';
import { SocialSharePanel } from '../social/SocialSharePanel';
import { AdvancedVotePanel } from '../voting/AdvancedVotePanel';
import { ConvictionMeter } from '../voting/ConvictionMeter';
import { PrimeTimeBanner } from '../voting/PrimeTimeBanner';
import { format } from 'date-fns';
import { AgenticStatusPanel } from './AgenticStatusPanel';

type Idea = Database['public']['Tables']['ideas']['Row'];

interface IdeaDetailsModalProps {
  idea: Idea;
  onClose: () => void;
}

const TRIGGER_TYPE_LABELS: Record<string, string> = {
  idea: 'Idea Trigger',
  mobilization: 'Mobilization',
  build: 'Build',
  knowledge: 'Knowledge',
  civic: 'Civic',
  crisis: 'Crisis',
};

export function IdeaDetailsModal({ idea, onClose }: IdeaDetailsModalProps) {
  const { voteCounts, refresh } = useVoteMomentum(idea.id);
  const { getRefinementSuggestions, refinement, loading } = useIdeaRefinement();
  const [showRefinement, setShowRefinement] = useState(false);

  const handleGetRefinement = async () => {
    setShowRefinement(true);
    await getRefinementSuggestions(idea.id);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-charcoal border border-steel max-w-4xl w-full my-8">
        <div className="p-8">
          <div className="flex items-start justify-between mb-6">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-3">
                <span className="text-xs font-mono text-fire uppercase tracking-wider">
                  {TRIGGER_TYPE_LABELS[idea.category || 'idea']}
                </span>
                <MomentumBadge
                  upward={voteCounts.upward}
                  tryAgain={voteCounts.try_again}
                  momentum={voteCounts.momentum}
                  size="sm"
                  showDetails={false}
                />
              </div>
              <h2 className="text-3xl font-barlow-condensed font-black text-bone uppercase tracking-wide mb-3">
                {idea.title}
              </h2>
              <p className="text-mist font-barlow leading-relaxed">
                {idea.description}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-mist hover:text-bone transition-colors ml-4"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="bg-steel p-4 border border-graphite">
              <div className="flex items-center space-x-2 mb-2">
                <TrendingUp className="h-4 w-4 text-fire" />
                <span className="text-xs text-dim font-barlow-condensed uppercase tracking-wider">
                  Impact Score
                </span>
              </div>
              <p className="text-2xl font-barlow-condensed font-black text-bone">
                {idea.impact_score || 0}
              </p>
            </div>

            <div className="bg-steel p-4 border border-graphite">
              <div className="flex items-center space-x-2 mb-2">
                <Calendar className="h-4 w-4 text-fire" />
                <span className="text-xs text-dim font-barlow-condensed uppercase tracking-wider">
                  Submitted
                </span>
              </div>
              <p className="text-sm font-barlow text-bone">
                {format(new Date(idea.created_at), 'MMM d, yyyy')}
              </p>
            </div>

            <div className="bg-steel p-4 border border-graphite">
              <div className="flex items-center space-x-2 mb-2">
                <User className="h-4 w-4 text-fire" />
                <span className="text-xs text-dim font-barlow-condensed uppercase tracking-wider">
                  Status
                </span>
              </div>
              <p className="text-sm font-barlow text-bone capitalize">
                {idea.status || 'Submitted'}
              </p>
            </div>
          </div>

          <div className="border-t border-steel pt-8">
            <h3 className="text-xl font-barlow-condensed font-bold text-bone uppercase tracking-wider mb-4">
              Community Voting
            </h3>
            <div className="space-y-6">
              <MomentumRecoveryBanner
                show={idea.refinement_status === 'resubmitted' && voteCounts.upward === 0 && voteCounts.try_again === 0}
                refinedAt={idea.last_refined_at || undefined}
              />

              {voteCounts.momentum >= 50 && (idea.impact_score || 0) >= 70 && (
                <CelebrationBanner
                  type="trigger_activated"
                  title="Trigger Activated!"
                  description="This idea has reached activation threshold and is now an active trigger. The community has spoken!"
                  momentum={voteCounts.momentum}
                  upwardTriggers={voteCounts.upward}
                />
              )}

              {voteCounts.upward >= 25 && voteCounts.momentum < 50 && (
                <CelebrationBanner
                  type="trending"
                  title="Trending Idea"
                  description="This idea is gaining significant community momentum. Keep the conversation going!"
                  momentum={voteCounts.momentum}
                  upwardTriggers={voteCounts.upward}
                />
              )}

              {voteCounts.upward >= 10 && voteCounts.upward < 25 && (
                <CelebrationBanner
                  type="milestone"
                  title="Momentum Building"
                  description="The community is rallying around this idea. Share it to gain more support!"
                  momentum={voteCounts.momentum}
                  upwardTriggers={voteCounts.upward}
                />
              )}

              <MomentumMilestone upward={voteCounts.upward} momentum={voteCounts.momentum} />

              <div className="flex items-center justify-between">
                <MomentumBadge
                  upward={voteCounts.upward}
                  tryAgain={voteCounts.try_again}
                  momentum={voteCounts.momentum}
                  size="lg"
                  showDetails={true}
                />
              </div>

              <VoteButtons ideaId={idea.id} onVoteSuccess={refresh} />

              <TryAgainInsightsPanel ideaId={idea.id} tryAgainCount={voteCounts.try_again} />

              {voteCounts.try_again >= 3 && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <Lightbulb className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <h4 className="text-sm font-barlow-condensed font-bold text-bone uppercase mb-2">
                        AI Co-Founder Available
                      </h4>
                      <p className="text-xs text-mist font-barlow mb-3">
                        Your idea has received {voteCounts.try_again} Try Again votes. Get personalized suggestions to strengthen your proposal.
                      </p>
                      <button
                        onClick={handleGetRefinement}
                        className="px-4 py-2 bg-amber-500/20 border border-amber-500/40 text-amber-200 hover:bg-amber-500/30 transition-all font-barlow-condensed font-bold uppercase text-xs tracking-wider"
                      >
                        Get AI Suggestions
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="bg-steel/30 border border-graphite p-4 mt-4">
                <h4 className="text-sm font-barlow-condensed font-bold text-bone uppercase mb-2">
                  How Voting Works
                </h4>
                <ul className="text-xs text-mist font-barlow space-y-1">
                  <li>• Vote <span className="text-green-400">Upward Trigger</span> to support this idea</li>
                  <li>• Vote <span className="text-amber-400">Try Again Trigger</span> to suggest refinement</li>
                  <li>• At 50 momentum + 70 impact score, the idea auto-activates as a trigger</li>
                  <li>• Milestones at 5, 10, 25, and 50 Upward Triggers unlock achievements</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="border-t border-steel pt-8 mt-8">
            <h3 className="text-xl font-barlow-condensed font-bold text-bone uppercase tracking-wider mb-4">
              Trigger Momentum System
            </h3>
            <TriggerMomentum ideaId={idea.id} impactScore={idea.impact_score || 0} />
          </div>

          <AgenticStatusPanel
            ideaId={idea.id}
            state={idea.agentic_validation_state}
            confidence={idea.agentic_validation_confidence}
            evaluatedAt={idea.agentic_last_evaluated_at}
            summary={idea.agentic_validation_summary}
          />

          <div className="border-t border-steel pt-8 mt-8 space-y-5">
            <div>
              <h3 className="text-xl font-barlow-condensed font-bold text-bone uppercase tracking-wider">
                Conviction Voting
              </h3>
              <p className="mt-1 text-sm text-mist">
                Advanced quadratic-credit voting is separate from Upward and Try Again momentum. Its score can activate Double Trigger and schedule Prime Time.
              </p>
            </div>
            <PrimeTimeBanner ideaId={idea.id} />
            <ConvictionMeter ideaId={idea.id} />
            <AdvancedVotePanel ideaId={idea.id} />
          </div>

          {idea.problem_statement && (
            <div className="mt-8 border-t border-steel pt-8">
              <h3 className="text-lg font-barlow-condensed font-bold text-bone uppercase tracking-wider mb-3">
                Problem Statement
              </h3>
              <p className="text-mist font-barlow leading-relaxed">
                {idea.problem_statement}
              </p>
            </div>
          )}

          {idea.solution_approach && (
            <div className="mt-6">
              <h3 className="text-lg font-barlow-condensed font-bold text-bone uppercase tracking-wider mb-3">
                Solution Approach
              </h3>
              <p className="text-mist font-barlow leading-relaxed">
                {idea.solution_approach}
              </p>
            </div>
          )}

          {idea.expected_outcomes && (
            <div className="mt-6">
              <h3 className="text-lg font-barlow-condensed font-bold text-bone uppercase tracking-wider mb-3">
                Expected Outcomes
              </h3>
              <p className="text-mist font-barlow leading-relaxed">
                {idea.expected_outcomes}
              </p>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-steel">
            <SocialSharePanel
              ideaId={idea.id}
              ideaTitle={idea.title}
              ideaDescription={idea.description}
              shareType="trigger_launch"
            />
          </div>

          <div className="mt-8 pt-6 border-t border-steel">
            <button
              onClick={onClose}
              className="w-full px-6 py-3 border border-steel text-mist hover:bg-steel transition-colors font-barlow"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {showRefinement && (
        <RefinementModal
          title={idea.title}
          refinement={refinement}
          loading={loading}
          onClose={() => setShowRefinement(false)}
        />
      )}
    </div>
  );
}
