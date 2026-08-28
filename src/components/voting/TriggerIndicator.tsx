import { Zap } from 'lucide-react';

interface TriggerIndicatorProps {
  isTriggered: boolean;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export function TriggerIndicator({ isTriggered, size = 'md', showLabel = true }: TriggerIndicatorProps) {
  const sizeClasses = {
    sm: 'text-base',
    md: 'text-2xl',
    lg: 'text-4xl'
  };

  const iconSizes = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-6 h-6'
  };

  return (
    <div className="flex items-center gap-2">
      <div className={`relative ${sizeClasses[size]}`}>
        {isTriggered ? (
          <span className="animate-pulse">🔵</span>
        ) : (
          <span>🟠</span>
        )}
        {isTriggered && (
          <div className="absolute inset-0 animate-ping opacity-75">
            🔵
          </div>
        )}
      </div>

      {showLabel && (
        <div className={`flex items-center gap-1 font-bold ${
          isTriggered ? 'text-indigo-400' : 'text-orange-400'
        }`}>
          <Zap className={iconSizes[size]} />
          <span className={size === 'sm' ? 'text-xs' : size === 'md' ? 'text-sm' : 'text-base'}>
            {isTriggered ? 'GG' : 'GG'}
          </span>
        </div>
      )}
    </div>
  );
}
