import { useState } from 'react';
import { Check, X } from 'lucide-react';

interface ApprovalActionButtonsProps {
  approvalRequestId: string;
  approvalType: string;
  onApprove: (requestId: string, approve: boolean, notes?: string) => Promise<void>;
}

export default function ApprovalActionButtons({
  approvalRequestId,
  approvalType,
  onApprove,
}: ApprovalActionButtonsProps) {
  const [loading, setLoading] = useState<'approve' | 'reject' | null>(null);
  const [notes, setNotes] = useState('');
  const [showNotes, setShowNotes] = useState(false);

  const handleAction = async (approve: boolean) => {
    try {
      setLoading(approve ? 'approve' : 'reject');
      await onApprove(approvalRequestId, approve, notes);
      setNotes('');
      setShowNotes(false);
    } catch (error) {
      console.error('Approval action failed:', error);
      alert(error instanceof Error ? error.message : 'Approval action failed');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="space-y-3">
      {showNotes && (
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Add optional notes..."
          className="w-full rounded-lg border border-slate-700/50 bg-slate-800/50 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500/50 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          rows={3}
        />
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => handleAction(true)}
          disabled={loading !== null}
          className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors"
        >
          <Check className="w-4 h-4" />
          {loading === 'approve' ? 'Approving...' : 'Approve'}
        </button>

        <button
          type="button"
          onClick={() => handleAction(false)}
          disabled={loading !== null}
          className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-sm font-medium text-rose-300 hover:bg-rose-500/20 disabled:opacity-60 transition-colors"
        >
          <X className="w-4 h-4" />
          {loading === 'reject' ? 'Rejecting...' : 'Reject'}
        </button>

        <button
          type="button"
          onClick={() => setShowNotes(!showNotes)}
          className="rounded-lg border border-slate-700/50 bg-slate-800/30 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700/30 transition-colors"
        >
          {showNotes ? 'Hide Notes' : 'Add Notes'}
        </button>
      </div>
    </div>
  );
}
