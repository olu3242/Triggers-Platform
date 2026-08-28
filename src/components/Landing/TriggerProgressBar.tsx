interface TriggerProgressBarProps {
  votes: number;
  singleTriggerThreshold?: number;
  doubleTriggerThreshold?: number;
  showLabels?: boolean;
}

export function TriggerProgressBar({
  votes,
  singleTriggerThreshold = 100,
  doubleTriggerThreshold = 500,
  showLabels = true,
}: TriggerProgressBarProps) {
  const singleProgress = Math.min((votes / singleTriggerThreshold) * 100, 100);
  const doubleProgress = Math.min((votes / doubleTriggerThreshold) * 100, 100);

  const isSingleTriggered = votes >= singleTriggerThreshold;
  const isDoubleTriggered = votes >= doubleTriggerThreshold;

  return (
    <div className="w-full">
      {showLabels && (
        <div className="flex items-center justify-between mb-3">
          <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-mist">
            Idea Support Progress
          </span>
          <span className="font-barlow-condensed font-bold text-sm text-fire">
            {votes.toLocaleString()} votes
          </span>
        </div>
      )}

      <div className="relative h-3 bg-[rgba(245,240,232,0.06)] border border-[rgba(245,240,232,0.08)] mb-4">
        <div
          className="absolute inset-y-0 left-0 transition-all duration-500 ease-out"
          style={{
            width: `${isDoubleTriggered ? 100 : singleProgress}%`,
            background: isDoubleTriggered
              ? 'linear-gradient(90deg, #FF3B1F 0%, #FF6B4A 100%)'
              : isSingleTriggered
              ? '#FF3B1F'
              : 'linear-gradient(90deg, rgba(255,59,31,0.3) 0%, rgba(255,59,31,0.6) 100%)',
          }}
        />

        {isSingleTriggered && !isDoubleTriggered && (
          <div
            className="absolute inset-y-0 left-0 transition-all duration-500 ease-out opacity-50"
            style={{
              width: `${doubleProgress}%`,
              background: 'linear-gradient(90deg, rgba(255,59,31,0.2) 0%, rgba(255,59,31,0.4) 100%)',
            }}
          />
        )}
      </div>

      {showLabels && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div
                className={`w-3 h-3 border-2 transition-colors ${
                  isSingleTriggered ? 'bg-fire border-fire' : 'border-[rgba(245,240,232,0.2)]'
                }`}
              />
              <span
                className={`text-xs transition-colors ${
                  isSingleTriggered ? 'text-fire font-medium' : 'text-mist'
                }`}
              >
                Single Trigger
              </span>
            </div>
            <span className="font-mono text-[10px] text-mist">
              {singleTriggerThreshold.toLocaleString()} votes
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div
                className={`w-3 h-3 border-2 transition-colors ${
                  isDoubleTriggered ? 'bg-fire border-fire' : 'border-[rgba(245,240,232,0.2)]'
                }`}
              />
              <span
                className={`text-xs transition-colors ${
                  isDoubleTriggered ? 'text-fire font-medium' : 'text-mist'
                }`}
              >
                Double Trigger
              </span>
            </div>
            <span className="font-mono text-[10px] text-mist">
              {doubleTriggerThreshold.toLocaleString()} votes
            </span>
          </div>
        </div>
      )}

      {isSingleTriggered && (
        <div className="mt-4 p-4 border-2 border-fire bg-[rgba(255,59,31,0.04)]">
          <p className="font-barlow-condensed font-bold text-sm uppercase tracking-wide text-fire flex items-center gap-2">
            <span className="block w-2 h-2 bg-fire animate-pulse" />
            {isDoubleTriggered ? 'Double Trigger Activated' : 'Single Trigger Activated'}
          </p>
          <p className="text-xs mt-1" style={{ color: 'rgba(245,240,232,0.6)' }}>
            {isDoubleTriggered
              ? 'This idea has exceptional community support and elevated visibility'
              : 'This idea has gained meaningful momentum and platform recognition'}
          </p>
        </div>
      )}
    </div>
  );
}
