import { ThumbsUp, CreditCard as Edit3, Trash2, TrendingUp, ArrowUp, RotateCcw, Zap } from 'lucide-react';
import { Database } from '../../lib/supabase';
import { useVoteMomentum } from '../../hooks/useVoteMomentum';
import { MomentumBadge } from '../shared/MomentumBadge';

type Idea = Database['public']['Tables']['ideas']['Row'];

interface IdeaCardProps {
  idea: Idea;
  onVote: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onViewDetails: (id: string) => void;
}

const TRIGGER_TYPE_LABELS: Record<string, string> = {
  idea: 'Idea Trigger',
  mobilization: 'Mobilization',
  build: 'Build',
  knowledge: 'Knowledge',
  civic: 'Civic',
  crisis: 'Crisis',
};

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  draft: { label: 'Draft', className: 'bg-steel text-ash border-graphite' },
  submitted: { label: 'Submitted', className: 'bg-steel text-mist border-graphite' },
  active_trigger: { label: 'Active Trigger', className: 'bg-spark bg-opacity-20 text-spark border-spark' },
  completed: { label: 'Completed', className: 'bg-green-500 bg-opacity-20 text-green-400 border-green-500' },
  archived: { label: 'Archived', className: 'bg-steel text-ash border-graphite' },
};

export function IdeaCard({ idea, onVote, onEdit, onDelete, onViewDetails }: IdeaCardProps) {
  const status = STATUS_LABELS[idea.status || 'submitted'];
  const { voteCounts } = useVoteMomentum(idea.id);

  return (
    <div className="bg-charcoal border border-steel p-6 hover:border-graphite transition-colors cursor-pointer" onClick={() => onViewDetails(idea.id)}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className="text-xs font-mono text-fire uppercase tracking-wider">
              {TRIGGER_TYPE_LABELS[idea.category || 'idea']}
            </span>
            <span className={`inline-flex items-center px-2 py-0.5 text-xs font-mono font-medium border ${status.className}`}>
              {status.label}
            </span>
            <MomentumBadge
              upward={voteCounts.upward}
              tryAgain={voteCounts.try_again}
              momentum={voteCounts.momentum}
              size="sm"
              showDetails={false}
            />
          </div>
          <h3 className="text-lg font-barlow-condensed font-semibold text-bone mb-2 uppercase tracking-wide">
            {idea.title}
          </h3>
          <p className="text-sm text-mist line-clamp-2 font-barlow">
            {idea.description}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-steel">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-fire">
            <ArrowUp className="h-4 w-4" />
            <span className="text-sm font-mono font-medium">{idea.upward_triggers || 0}</span>
          </div>
          <div className="flex items-center gap-1.5 text-ember">
            <RotateCcw className="h-4 w-4" />
            <span className="text-sm font-mono font-medium">{idea.try_again_triggers || 0}</span>
          </div>
          <div className="flex items-center gap-1.5 text-bone">
            <Zap className="h-4 w-4" />
            <span className="text-sm font-mono font-medium">{idea.momentum_score || 0}</span>
          </div>
          <div className="flex items-center gap-1.5 text-spark">
            <TrendingUp className="h-4 w-4" />
            <span className="text-sm font-mono font-medium">{idea.impact_score || 0}</span>
          </div>
        </div>

        <div className="flex items-center space-x-2" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => onVote(idea.id)}
            className="p-2 text-fire hover:bg-steel transition-colors"
            title="Vote for this idea"
          >
            <ThumbsUp className="h-5 w-5" />
          </button>
          <button
            onClick={() => onEdit(idea.id)}
            className="p-2 text-mist hover:bg-steel transition-colors"
            title="Edit idea"
          >
            <Edit3 className="h-5 w-5" />
          </button>
          <button
            onClick={() => onDelete(idea.id)}
            className="p-2 text-fire hover:bg-steel transition-colors"
            title="Delete idea"
          >
            <Trash2 className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-steel">
        <p className="text-xs text-ash font-mono">
          SUBMITTED {new Date(idea.created_at).toLocaleDateString().toUpperCase()}
        </p>
      </div>
    </div>
  );
}
