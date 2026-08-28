import { AlertCircle, TrendingDown, Target, Zap, Users, Clock, HelpCircle } from 'lucide-react';
import { useFeedbackInsights } from '../../hooks/useFeedbackInsights';

interface TryAgainInsightsPanelProps {
  ideaId: string;
  tryAgainCount: number;
}

const CATEGORY_CONFIG = {
  scope: {
    icon: Target,
    label: 'Needs Clearer Scope',
    description: 'Define boundaries and focus area more precisely',
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-blue-500/30',
  },
  feasibility: {
    icon: TrendingDown,
    label: 'Needs Feasibility Evidence',
    description: 'Show how this can realistically be built',
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/10',
    borderColor: 'border-purple-500/30',
  },
  impact: {
    icon: Zap,
    label: 'Needs Stronger Impact Case',
    description: 'Demonstrate measurable outcomes and benefits',
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/10',
    borderColor: 'border-amber-500/30',
  },
  pilot: {
    icon: Users,
    label: 'Needs Pilot Plan',
    description: 'Outline how to test this with real users first',
    color: 'text-green-400',
    bgColor: 'bg-green-500/10',
    borderColor: 'border-green-500/30',
  },
  resources: {
    icon: Users,
    label: 'Needs Resource Planning',
    description: 'Clarify team, budget, and tools required',
    color: 'text-orange-400',
    bgColor: 'bg-orange-500/10',
    borderColor: 'border-orange-500/30',
  },
  timeline: {
    icon: Clock,
    label: 'Needs Timeline Clarity',
    description: 'Break down milestones and delivery phases',
    color: 'text-cyan-400',
    bgColor: 'bg-cyan-500/10',
    borderColor: 'border-cyan-500/30',
  },
  other: {
    icon: HelpCircle,
    label: 'Other Feedback',
    description: 'Review additional community suggestions',
    color: 'text-gray-400',
    bgColor: 'bg-gray-500/10',
    borderColor: 'border-gray-500/30',
  },
};

export function TryAgainInsightsPanel({ ideaId, tryAgainCount }: TryAgainInsightsPanelProps) {
  const { insights, loading } = useFeedbackInsights(ideaId);

  if (tryAgainCount === 0) {
    return null;
  }

  const hasInsights = insights && insights.length > 0;

  return (
    <div className="bg-gradient-to-br from-amber-500/5 to-orange-500/5 border border-amber-500/20 rounded-lg p-6">
      <div className="flex items-start gap-3 mb-4">
        <AlertCircle className="w-6 h-6 text-amber-400 flex-shrink-0 mt-1" />
        <div className="flex-1">
          <h3 className="text-lg font-barlow-condensed font-bold text-bone uppercase tracking-wider">
            Community Feedback Insights
          </h3>
          <p className="text-sm text-mist font-barlow mt-1">
            {tryAgainCount} builders voted Try Again. Here's what they think needs work:
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-8">
          <div className="w-6 h-6 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : hasInsights ? (
        <div className="space-y-3">
          {insights.map((insight) => {
            const config = CATEGORY_CONFIG[insight.category as keyof typeof CATEGORY_CONFIG] || CATEGORY_CONFIG.other;
            const Icon = config.icon;

            return (
              <div
                key={insight.category}
                className={`${config.bgColor} ${config.borderColor} border rounded-lg p-4 transition-all hover:scale-[1.02]`}
              >
                <div className="flex items-start gap-3">
                  <Icon className={`w-5 h-5 ${config.color} flex-shrink-0 mt-0.5`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h4 className={`text-sm font-barlow-condensed font-bold ${config.color} uppercase tracking-wide`}>
                        {config.label}
                      </h4>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-xs font-barlow text-mist">
                          {insight.count} {insight.count === 1 ? 'vote' : 'votes'}
                        </span>
                        <span className="px-2 py-0.5 bg-black/30 rounded text-xs font-mono font-bold text-bone">
                          {insight.percentage}%
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-dim font-barlow mb-2">
                      {config.description}
                    </p>
                    {insight.sample_feedback && (
                      <div className="mt-2 pt-2 border-t border-white/10">
                        <p className="text-xs italic text-mist/80 font-barlow">
                          "{insight.sample_feedback}"
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          <div className="mt-4 pt-4 border-t border-amber-500/20">
            <p className="text-xs text-dim font-barlow text-center">
              Use these insights to refine your idea and resubmit with stronger evidence
            </p>
          </div>
        </div>
      ) : (
        <div className="text-center py-6">
          <p className="text-sm text-dim font-barlow">
            No detailed feedback yet. Voters can add feedback categories to help guide refinement.
          </p>
        </div>
      )}
    </div>
  );
}
