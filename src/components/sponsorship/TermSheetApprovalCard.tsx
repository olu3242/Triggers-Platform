import { useState } from 'react';
import { CheckCircle, XCircle, Clock } from 'lucide-react';

interface TermSheetApproval {
  approval_status: string;
  approved_by: string | null;
  approval_notes: string | null;
  approved_at: string | null;
}

interface Props {
  approval: TermSheetApproval;
  termSheetId: string;
  onApprove?: (notes: string) => void;
  onReject?: (notes: string) => void;
  canApprove?: boolean;
}

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  approved: 'bg-green-500/20 text-green-300 border-green-500/30',
  rejected: 'bg-red-500/20 text-red-300 border-red-500/30',
};

const statusIcons: Record<string, any> = {
  pending: Clock,
  approved: CheckCircle,
  rejected: XCircle,
};

export function TermSheetApprovalCard({ approval, termSheetId, onApprove, onReject, canApprove }: Props) {
  const [notes, setNotes] = useState('');
  const [processing, setProcessing] = useState(false);

  const StatusIcon = statusIcons[approval.approval_status] || Clock;

  const handleApprove = async () => {
    if (!onApprove) return;
    setProcessing(true);
    await onApprove(notes);
    setProcessing(false);
  };

  const handleReject = async () => {
    if (!onReject) return;
    setProcessing(true);
    await onReject(notes);
    setProcessing(false);
  };

  return (
    <div className={`rounded-lg border p-6 ${statusColors[approval.approval_status] || 'bg-slate-800 text-slate-300 border-slate-700'}`}>
      <div className="flex items-center gap-3 mb-4">
        <StatusIcon className="w-6 h-6" />
        <div>
          <h3 className="text-lg font-semibold">Term Sheet Approval Status</h3>
          <p className="text-sm opacity-80 mt-1 capitalize">{approval.approval_status.replace('_', ' ')}</p>
        </div>
      </div>

      {approval.approved_at && (
        <p className="text-sm opacity-80 mb-2">
          {approval.approval_status === 'approved' ? 'Approved' : 'Rejected'} on {new Date(approval.approved_at).toLocaleString()}
        </p>
      )}

      {approval.approval_notes && (
        <div className="mt-4 p-3 bg-black/20 rounded-lg">
          <p className="text-sm font-medium mb-1">Notes:</p>
          <p className="text-sm opacity-90">{approval.approval_notes}</p>
        </div>
      )}

      {canApprove && approval.approval_status === 'pending' && (
        <div className="mt-6 space-y-3">
          <div>
            <label className="block text-sm font-medium mb-2">Approval Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add notes about this term sheet approval..."
              rows={3}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex gap-3">
            <button
              onClick={handleApprove}
              disabled={processing}
              className="flex-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <CheckCircle className="w-4 h-4" />
              {processing ? 'Processing...' : 'Approve'}
            </button>
            <button
              onClick={handleReject}
              disabled={processing}
              className="flex-1 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <XCircle className="w-4 h-4" />
              {processing ? 'Processing...' : 'Reject'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
