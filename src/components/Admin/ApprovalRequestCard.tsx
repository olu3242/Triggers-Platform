import StatusBadge from './StatusBadge';
import ApprovalChecksDrawer from './ApprovalChecksDrawer';
import ApprovalActionButtons from './ApprovalActionButtons';

interface ApprovalRequestCardProps {
  request: any;
  checks: any[];
  onApprove: (requestId: string, approve: boolean, notes?: string) => Promise<void>;
}

export default function ApprovalRequestCard({
  request,
  checks,
  onApprove,
}: ApprovalRequestCardProps) {
  return (
    <div className="rounded-xl border border-slate-700/50 bg-slate-900/50 p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={request.status} />
            <span className="rounded-full bg-slate-800/50 px-3 py-1 text-xs text-slate-300 border border-slate-700/30">
              {request.approval_type.replace(/_/g, ' ')}
            </span>
            <span className="rounded-full bg-slate-800/50 px-3 py-1 text-xs text-slate-300 border border-slate-700/30">
              {request.entity_type}
            </span>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-white capitalize">
              {request.approval_type.replace(/_/g, ' ')}
            </h3>
            <p className="text-sm text-slate-400 mt-1">Entity ID: {request.entity_id}</p>
          </div>

          {request.validation_summary && Object.keys(request.validation_summary).length > 0 && (
            <div className="rounded-lg bg-slate-950/50 border border-slate-800/50 p-3">
              <p className="text-xs font-medium text-slate-400 mb-2">Validation Summary</p>
              <div className="space-y-1 text-xs text-slate-300">
                {request.validation_summary.current_stage && (
                  <p>
                    <span className="text-slate-500">Current Stage:</span>{' '}
                    {request.validation_summary.current_stage}
                  </p>
                )}
                {request.validation_summary.target_stage && (
                  <p>
                    <span className="text-slate-500">Target Stage:</span>{' '}
                    {request.validation_summary.target_stage}
                  </p>
                )}
                {request.validation_summary.validation_status && (
                  <p>
                    <span className="text-slate-500">Status:</span>{' '}
                    <StatusBadge status={request.validation_summary.validation_status} />
                  </p>
                )}
                {typeof request.validation_summary.failed_count !== 'undefined' && (
                  <p>
                    <span className="text-slate-500">Failed Checks:</span>{' '}
                    {request.validation_summary.failed_count}
                  </p>
                )}
                {typeof request.validation_summary.warning_count !== 'undefined' && (
                  <p>
                    <span className="text-slate-500">Warning Checks:</span>{' '}
                    {request.validation_summary.warning_count}
                  </p>
                )}
              </div>
            </div>
          )}

          <ApprovalChecksDrawer checks={checks} />

          <p className="text-xs text-slate-500">
            Created: {new Date(request.created_at).toLocaleString()}
          </p>

          {request.reviewed_at && (
            <p className="text-xs text-slate-500">
              Reviewed: {new Date(request.reviewed_at).toLocaleString()}
            </p>
          )}

          {request.approval_notes && (
            <div className="rounded-lg bg-slate-950/50 border border-slate-800/50 p-3">
              <p className="text-xs font-medium text-slate-400 mb-1">Notes</p>
              <p className="text-sm text-slate-300">{request.approval_notes}</p>
            </div>
          )}
        </div>

        {['pending', 'validated'].includes(request.status) && (
          <div className="lg:ml-4">
            <ApprovalActionButtons
              approvalRequestId={request.id}
              approvalType={request.approval_type}
              onApprove={onApprove}
            />
          </div>
        )}
      </div>
    </div>
  );
}
