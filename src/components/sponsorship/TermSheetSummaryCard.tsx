import { FileText, Calendar, DollarSign, Percent } from 'lucide-react';

interface TermSheet {
  id: string;
  sheet_title: string;
  sponsor_class: string;
  status: string;
  term_length_months: number;
  activation_fee: number;
  success_fee_percent: number;
  equity_percent: number;
  revenue_share_percent: number;
  revenue_share_cap_multiple: number;
  exclusivity_scope: string;
  created_at: string;
  approved_at: string | null;
}

interface Props {
  termSheet: TermSheet;
  onClick?: () => void;
}

const statusColors: Record<string, string> = {
  draft: 'bg-slate-600 text-slate-300',
  pending_approval: 'bg-yellow-500/20 text-yellow-300',
  approved: 'bg-green-500/20 text-green-300',
  rejected: 'bg-red-500/20 text-red-300',
  issued: 'bg-blue-500/20 text-blue-300',
  archived: 'bg-slate-600 text-slate-400',
};

export function TermSheetSummaryCard({ termSheet, onClick }: Props) {
  return (
    <div
      onClick={onClick}
      className={`bg-slate-800 rounded-lg border border-slate-700 p-6 ${onClick ? 'cursor-pointer hover:border-blue-500 transition-colors' : ''}`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <FileText className="w-5 h-5 text-blue-400" />
            <h3 className="text-lg font-semibold text-white">{termSheet.sheet_title}</h3>
          </div>
        </div>
        <span className={`px-3 py-1 rounded text-xs font-medium ${statusColors[termSheet.status] || 'bg-slate-600 text-slate-300'}`}>
          {termSheet.status.replace('_', ' ')}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="flex items-center gap-2 text-sm">
          <Calendar className="w-4 h-4 text-slate-500" />
          <span className="text-slate-400">Term: <span className="text-white">{termSheet.term_length_months} months</span></span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-slate-400">Exclusivity: <span className="text-white capitalize">{termSheet.exclusivity_scope?.replace('_', ' ')}</span></span>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-700 space-y-2">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2 text-slate-400">
            <DollarSign className="w-4 h-4" />
            <span>Activation Fee</span>
          </div>
          <span className="text-white font-medium">${termSheet.activation_fee.toLocaleString()}</span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2 text-slate-400">
            <Percent className="w-4 h-4" />
            <span>Success Fee</span>
          </div>
          <span className="text-white font-medium">{termSheet.success_fee_percent}%</span>
        </div>

        {termSheet.equity_percent > 0 && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400">Equity</span>
            <span className="text-white font-medium">{termSheet.equity_percent}%</span>
          </div>
        )}

        {termSheet.revenue_share_percent > 0 && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400">Revenue Share</span>
            <span className="text-white font-medium">
              {termSheet.revenue_share_percent}%
              {termSheet.revenue_share_cap_multiple > 0 && ` (${termSheet.revenue_share_cap_multiple}x cap)`}
            </span>
          </div>
        )}
      </div>

      {termSheet.approved_at && (
        <div className="mt-4 pt-4 border-t border-slate-700">
          <p className="text-xs text-slate-400">
            Approved {new Date(termSheet.approved_at).toLocaleDateString()}
          </p>
        </div>
      )}
    </div>
  );
}
