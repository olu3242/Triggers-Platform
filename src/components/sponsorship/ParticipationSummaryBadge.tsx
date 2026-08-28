import { TrendingUp } from 'lucide-react';

interface Props {
  activationFee: number;
  successFeePercent: number;
  equityPercent: number;
  revenueSharePercent: number;
  revenueShareCapMultiple: number;
  compact?: boolean;
}

export function ParticipationSummaryBadge({
  activationFee,
  successFeePercent,
  equityPercent,
  revenueSharePercent,
  revenueShareCapMultiple,
  compact = false,
}: Props) {
  const parts: string[] = [];

  if (activationFee > 0) {
    parts.push(`$${activationFee.toLocaleString()} activation`);
  }
  if (successFeePercent > 0) {
    parts.push(`${successFeePercent}% success`);
  }
  if (equityPercent > 0) {
    parts.push(`${equityPercent}% equity`);
  }
  if (revenueSharePercent > 0) {
    parts.push(
      `${revenueSharePercent}% rev share${
        revenueShareCapMultiple > 0 ? ` (${revenueShareCapMultiple}x)` : ''
      }`
    );
  }

  if (parts.length === 0) {
    parts.push('No participation');
  }

  if (compact) {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1 bg-green-500/20 border border-green-500/30 rounded-lg">
        <TrendingUp className="w-4 h-4 text-green-400" />
        <span className="text-xs font-medium text-green-300">
          {parts.join(' + ')}
        </span>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 rounded-lg border border-slate-700 p-4">
      <div className="flex items-center gap-3 mb-3">
        <TrendingUp className="w-5 h-5 text-green-400" />
        <h4 className="text-sm font-semibold text-white">TRIGGERS Participation</h4>
      </div>
      <div className="flex flex-wrap gap-2">
        {parts.map((part, index) => (
          <span
            key={index}
            className="px-3 py-1 bg-green-500/20 border border-green-500/30 rounded text-sm font-medium text-green-300"
          >
            {part}
          </span>
        ))}
      </div>
    </div>
  );
}
