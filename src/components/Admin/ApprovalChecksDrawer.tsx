import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import StatusBadge from './StatusBadge';

interface ApprovalCheck {
  id: string;
  check_key: string;
  check_status: string;
  message: string;
}

interface ApprovalChecksDrawerProps {
  checks: ApprovalCheck[];
}

export default function ApprovalChecksDrawer({ checks }: ApprovalChecksDrawerProps) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-lg border border-slate-700/50 bg-slate-800/30 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700/30 transition-colors"
      >
        {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        {open ? 'Hide Checks' : 'View Checks'}
        <span className="ml-1 text-xs text-slate-500">({checks.length})</span>
      </button>

      {open && (
        <div className="mt-3 rounded-xl bg-slate-900/50 border border-slate-700/50 p-4">
          <div className="space-y-3">
            {checks.length === 0 ? (
              <p className="text-sm text-slate-400">No validation checks found.</p>
            ) : (
              checks.map((check) => (
                <div
                  key={check.id}
                  className="rounded-lg border border-slate-800/50 bg-slate-950/50 p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-white mb-1">
                        {check.check_key.replace(/_/g, ' ')}
                      </p>
                      <p className="text-sm text-slate-400">{check.message}</p>
                    </div>
                    <StatusBadge status={check.check_status} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
