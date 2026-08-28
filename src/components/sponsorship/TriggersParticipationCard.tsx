import { TrendingUp, Percent, DollarSign, Share2 } from 'lucide-react';

interface SponsorshipParticipation {
  triggers_fee_type: string;
  activation_fee: number;
  success_fee_percent: number;
  equity_percent: number;
  revenue_share_percent: number;
  revenue_share_cap_multiple: number;
  notes: string | null;
}

interface Props {
  participation: SponsorshipParticipation;
}

const feeTypeLabels: Record<string, string> = {
  activation_plus_success: 'Activation + Success Fee',
  activation_plus_equity: 'Activation + Equity',
  success_only: 'Success Fee Only',
  revenue_share: 'Revenue Share',
  hybrid: 'Hybrid Model',
};

export function TriggersParticipationCard({ participation }: Props) {
  return (
    <div className="bg-slate-900 rounded-lg border border-slate-700 p-6">
      <div className="flex items-center gap-3 mb-6">
        <TrendingUp className="w-6 h-6 text-green-400" />
        <div>
          <h3 className="text-lg font-semibold text-white">TRIGGERS Participation</h3>
          <p className="text-sm text-slate-400 mt-1">
            {feeTypeLabels[participation.triggers_fee_type] || participation.triggers_fee_type}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {participation.activation_fee > 0 && (
          <div className="flex items-center justify-between p-3 bg-slate-800 rounded-lg">
            <div className="flex items-center gap-3">
              <DollarSign className="w-5 h-5 text-blue-400" />
              <span className="text-slate-300">Activation Fee</span>
            </div>
            <span className="text-white font-semibold">
              ${participation.activation_fee.toLocaleString()}
            </span>
          </div>
        )}

        {participation.success_fee_percent > 0 && (
          <div className="flex items-center justify-between p-3 bg-slate-800 rounded-lg">
            <div className="flex items-center gap-3">
              <Percent className="w-5 h-5 text-green-400" />
              <span className="text-slate-300">Success Fee</span>
            </div>
            <span className="text-white font-semibold">
              {participation.success_fee_percent}%
            </span>
          </div>
        )}

        {participation.equity_percent > 0 && (
          <div className="flex items-center justify-between p-3 bg-slate-800 rounded-lg">
            <div className="flex items-center gap-3">
              <Share2 className="w-5 h-5 text-purple-400" />
              <span className="text-slate-300">Equity Participation</span>
            </div>
            <span className="text-white font-semibold">
              {participation.equity_percent}%
            </span>
          </div>
        )}

        {participation.revenue_share_percent > 0 && (
          <div className="flex items-center justify-between p-3 bg-slate-800 rounded-lg">
            <div className="flex items-center gap-3">
              <TrendingUp className="w-5 h-5 text-orange-400" />
              <div className="flex-1">
                <span className="text-slate-300">Revenue Share</span>
                {participation.revenue_share_cap_multiple > 0 && (
                  <p className="text-xs text-slate-500 mt-1">
                    Until {participation.revenue_share_cap_multiple}x cap
                  </p>
                )}
              </div>
            </div>
            <span className="text-white font-semibold">
              {participation.revenue_share_percent}%
            </span>
          </div>
        )}
      </div>

      {participation.notes && (
        <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
          <p className="text-sm text-blue-300">{participation.notes}</p>
        </div>
      )}

      <div className="mt-6 pt-4 border-t border-slate-700">
        <p className="text-xs text-slate-500">
          Default TRIGGERS Model: Activation Fee (configurable) + 10% Success Fee + Optional 3-5% Equity or 7% Revenue Share until 2x cap
        </p>
      </div>
    </div>
  );
}
