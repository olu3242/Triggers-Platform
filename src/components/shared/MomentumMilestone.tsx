import { Trophy, Zap, Rocket, Star } from 'lucide-react';

interface MomentumMilestoneProps {
  upward: number;
  momentum: number;
}

export function MomentumMilestone({ upward, momentum }: MomentumMilestoneProps) {
  const milestones = [
    { threshold: 5, icon: Star, label: 'Gaining Momentum', color: 'text-blue-400' },
    { threshold: 10, icon: Zap, label: 'Community Validated', color: 'text-yellow-400' },
    { threshold: 25, icon: Trophy, label: 'Trending', color: 'text-purple-400' },
    { threshold: 50, icon: Rocket, label: 'Ready for Activation', color: 'text-fire' },
  ];

  const currentMilestone = milestones
    .slice()
    .reverse()
    .find((m) => upward >= m.threshold);

  if (!currentMilestone) return null;

  const Icon = currentMilestone.icon;

  return (
    <div className="flex items-center space-x-2 bg-charcoal border border-steel px-4 py-2">
      <Icon className={`h-5 w-5 ${currentMilestone.color}`} />
      <div className="flex flex-col">
        <span className="text-xs text-dim uppercase font-barlow-condensed tracking-wider">
          Milestone
        </span>
        <span className={`text-sm font-barlow-condensed font-bold ${currentMilestone.color}`}>
          {currentMilestone.label}
        </span>
      </div>
      <div className="ml-4 flex items-center space-x-1">
        <span className="text-lg font-barlow-condensed font-black text-bone">
          {upward}
        </span>
        <span className="text-xs text-dim uppercase">upward</span>
        <span className="text-xs text-dim">({momentum >= 0 ? '+' : ''}{momentum} net)</span>
      </div>
    </div>
  );
}
