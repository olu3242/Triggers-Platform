import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface MomentumBadgeProps {
  upward: number;
  tryAgain: number;
  momentum: number;
  size?: 'sm' | 'md' | 'lg';
  showDetails?: boolean;
}

export function MomentumBadge({ upward, tryAgain, momentum, size = 'md', showDetails = true }: MomentumBadgeProps) {
  const sizeClasses = {
    sm: 'text-xs px-2 py-1',
    md: 'text-sm px-3 py-1.5',
    lg: 'text-base px-4 py-2',
  };

  const iconSizes = {
    sm: 'h-3 w-3',
    md: 'h-4 w-4',
    lg: 'h-5 w-5',
  };

  const getMomentumColor = () => {
    if (momentum > 10) return 'bg-green-600 text-white';
    if (momentum > 0) return 'bg-green-700 text-white';
    if (momentum === 0) return 'bg-steel text-dim';
    if (momentum > -10) return 'bg-amber-600 text-white';
    return 'bg-red-600 text-white';
  };

  const getMomentumIcon = () => {
    if (momentum > 0) return <TrendingUp className={iconSizes[size]} />;
    if (momentum < 0) return <TrendingDown className={iconSizes[size]} />;
    return <Minus className={iconSizes[size]} />;
  };

  return (
    <div className="flex items-center space-x-2">
      {showDetails && (
        <>
          <div className={`flex items-center space-x-1 bg-green-900/30 text-green-400 border border-green-700 ${sizeClasses[size]} font-barlow`}>
            <TrendingUp className={iconSizes[size]} />
            <span>{upward}</span>
          </div>
          <div className={`flex items-center space-x-1 bg-amber-900/30 text-amber-400 border border-amber-700 ${sizeClasses[size]} font-barlow`}>
            <TrendingDown className={iconSizes[size]} />
            <span>{tryAgain}</span>
          </div>
        </>
      )}
      <div className={`flex items-center space-x-1 ${getMomentumColor()} ${sizeClasses[size]} font-barlow-condensed font-bold`}>
        {getMomentumIcon()}
        <span>{momentum > 0 ? '+' : ''}{momentum}</span>
        <span className="uppercase text-xs opacity-75">momentum</span>
      </div>
    </div>
  );
}
