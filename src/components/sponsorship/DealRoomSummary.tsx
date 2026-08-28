import { FileText, Download } from 'lucide-react';

interface DealRoomData {
  commitment: any;
  terms: any;
  participation: any;
  warranties: any[];
  conditions: any[];
  milestones: any[];
  approval: any;
  generated_at: string;
}

interface Props {
  dealRoom: {
    id: string;
    room_status: string;
    summary: DealRoomData;
    created_at: string;
  };
}

export function DealRoomSummary({ dealRoom }: Props) {
  const { summary } = dealRoom;

  const handleExport = () => {
    const exportData = {
      deal_room_id: dealRoom.id,
      generated_at: summary.generated_at,
      commitment: summary.commitment,
      terms: summary.terms,
      triggers_participation: summary.participation,
      warranties: summary.warranties,
      conditions: summary.conditions,
      milestones: summary.milestones,
      approval_status: summary.approval,
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `deal-room-${dealRoom.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <FileText className="w-6 h-6 text-blue-400" />
          <div>
            <h3 className="text-lg font-semibold text-white">Deal Room Summary</h3>
            <p className="text-sm text-slate-400 mt-1">
              Generated {new Date(summary.generated_at).toLocaleString()}
            </p>
          </div>
        </div>
        <button
          onClick={handleExport}
          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center gap-2"
        >
          <Download className="w-4 h-4" />
          Export
        </button>
      </div>

      <div className="space-y-6">
        <div className="bg-slate-900 rounded-lg p-4">
          <h4 className="text-sm font-semibold text-slate-300 mb-3">Commitment Overview</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-slate-500">Title</p>
              <p className="text-white mt-1">{summary.commitment?.title || 'N/A'}</p>
            </div>
            <div>
              <p className="text-slate-500">Type</p>
              <p className="text-white mt-1">{summary.commitment?.commitment_type || 'N/A'}</p>
            </div>
            <div>
              <p className="text-slate-500">Value</p>
              <p className="text-white mt-1">
                ${summary.commitment?.commitment_value?.toLocaleString() || 0} {summary.commitment?.currency || 'USD'}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Status</p>
              <p className="text-white mt-1 capitalize">{summary.commitment?.status || 'N/A'}</p>
            </div>
          </div>
        </div>

        <div className="bg-slate-900 rounded-lg p-4">
          <h4 className="text-sm font-semibold text-slate-300 mb-3">Terms</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-slate-500">Exclusivity</p>
              <p className="text-white mt-1 capitalize">{summary.terms?.exclusivity_scope?.replace('_', ' ') || 'Non-exclusive'}</p>
            </div>
            <div>
              <p className="text-slate-500">Term Length</p>
              <p className="text-white mt-1">{summary.terms?.term_length_months || 6} months</p>
            </div>
            <div>
              <p className="text-slate-500">IP Ownership</p>
              <p className="text-white mt-1">{summary.terms?.ip_ownership_model?.replace('_', ' ') || 'Founder retains'}</p>
            </div>
          </div>
        </div>

        <div className="bg-slate-900 rounded-lg p-4">
          <h4 className="text-sm font-semibold text-slate-300 mb-3">TRIGGERS Participation</h4>
          <div className="space-y-2 text-sm">
            {summary.participation?.activation_fee > 0 && (
              <p className="text-slate-400">
                Activation Fee: <span className="text-white">${summary.participation.activation_fee.toLocaleString()}</span>
              </p>
            )}
            {summary.participation?.success_fee_percent > 0 && (
              <p className="text-slate-400">
                Success Fee: <span className="text-white">{summary.participation.success_fee_percent}%</span>
              </p>
            )}
            {summary.participation?.equity_percent > 0 && (
              <p className="text-slate-400">
                Equity: <span className="text-white">{summary.participation.equity_percent}%</span>
              </p>
            )}
            {summary.participation?.revenue_share_percent > 0 && (
              <p className="text-slate-400">
                Revenue Share: <span className="text-white">{summary.participation.revenue_share_percent}%</span>
                {summary.participation.revenue_share_cap_multiple > 0 && (
                  <span className="text-slate-500"> until {summary.participation.revenue_share_cap_multiple}x cap</span>
                )}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-slate-900 rounded-lg p-4">
            <h4 className="text-sm font-semibold text-slate-300 mb-2">Warranties</h4>
            <p className="text-slate-400 text-sm">{summary.warranties?.length || 0} warranties defined</p>
          </div>
          <div className="bg-slate-900 rounded-lg p-4">
            <h4 className="text-sm font-semibold text-slate-300 mb-2">Conditions</h4>
            <p className="text-slate-400 text-sm">{summary.conditions?.length || 0} conditions applied</p>
          </div>
        </div>

        <div className="bg-slate-900 rounded-lg p-4">
          <h4 className="text-sm font-semibold text-slate-300 mb-2">Milestones</h4>
          <p className="text-slate-400 text-sm">{summary.milestones?.length || 0} milestones configured</p>
        </div>
      </div>
    </div>
  );
}
